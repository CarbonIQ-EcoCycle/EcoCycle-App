import { NextRequest, NextResponse } from 'next/server';
import { MATERIALS, type MaterialClassId } from '@/lib/taxonomy';

const VALID_CLASSES = Object.keys(MATERIALS) as MaterialClassId[];

const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
];

function stripBase64Prefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1).trim();
  }
  return input.trim();
}

function extractJsonPayload(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const startIdx = cleaned.indexOf('{');
    const endIdx = cleaned.lastIndexOf('}');
    if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
      return JSON.parse(cleaned.slice(startIdx, endIdx + 1)) as Record<string, unknown>;
    }
    throw new Error('Model did not return valid JSON.');
  }
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured in the server environment', fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const rawImage: string | undefined = body?.imageBase64;
    const mimeType: string =
      typeof body?.mimeType === 'string' && body.mimeType.trim()
        ? body.mimeType.trim()
        : 'image/jpeg';

    if (!rawImage || typeof rawImage !== 'string') {
      return NextResponse.json({ error: 'Missing imageBase64 payload' }, { status: 400 });
    }

    const imageBase64 = stripBase64Prefix(rawImage);
    if (!imageBase64) {
      return NextResponse.json({ error: 'Empty imageBase64 payload' }, { status: 400 });
    }

    const configuredModel = process.env.GEMINI_VISION_MODEL?.trim();
    const modelsToTry = configuredModel
      ? [configuredModel, ...DEFAULT_MODEL_CHAIN.filter((m) => m !== configuredModel)]
      : DEFAULT_MODEL_CHAIN;

    const prompt = `You are a waste & packaging classification specialist operating in Accra, Ghana and EU CBAM scrap verification.
Classify the primary item in this photo into EXACTLY ONE of these 11 enum IDs:
${VALID_CLASSES.join(', ')}

Rules:
- EPS_STYROFOAM: expanded polystyrene takeaway pack / foam box.
- RIGID_PP_PET: clear, translucent, or flexible polypropylene/PET/HDPE takeaway tub, drink bottle, or plastic food container.
- LINED_PAPER_CARTON: paperboard food box/cup with glossy wax or thin plastic moisture barrier.
- UNLINED_AGRI_FIBER: matte fibrous bagasse, sugarcane pulp, or plain unlined plant fiber container.
- ALUMINIUM_FOIL_TRAY: disposable foil takeaway pan or bundled clean foil.
- THIN_LDPE_BAG: thin polythene ("rubber") takeaway bag or sachet water film.
- REUSABLE_CONTAINER: intact reusable bowl, mug, tiffin, stainless steel, glass, glazed/unglazed ceramic, porcelain, or intact melamine tableware.
- BROKEN_MELAMINE_THERMOSET: cracked, chipped, or broken glossy rigid dining plate/bowl/mug (melamine thermoset resin or broken non-recyclable ceramic dishware—never dispatch as recyclable plastic; state clearly in reasoning if ceramic).
- SCRAP_IRON, SCRAP_STEEL, SCRAP_ALUMINIUM: industrial or household scrap metals.

Set "isGlossyOrAmbiguousBowl": true if the item is a rigid, glossy, opaque bowl, mug, or plate where ceramic, melamine thermoset resin, and thick recyclable PP/HDPE plastic could visually confuse a 2D camera.

Return ONLY valid JSON with keys:
{
  "predictedClass": "<ONE_OF_THE_11_IDS>",
  "confidence": 0.0,
  "isGlossyOrAmbiguousBowl": false,
  "reasoning": "<one concise sentence naming the detected material, e.g. ceramic, melamine, PET, etc.>"
}`;

    const requestBody = JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: imageBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    let lastStatus = 502;
    let lastErrorText = '';
    let lastModel = modelsToTry[0];

    for (const model of modelsToTry) {
      lastModel = model;
      const geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: requestBody,
        }
      );

      if (!geminiRes.ok) {
        lastStatus = geminiRes.status;
        lastErrorText = await geminiRes.text();
        // Auto-retry next model in chain if model ID is unavailable or overloaded
        if (geminiRes.status === 404 || geminiRes.status === 503) {
          continue;
        }
        return NextResponse.json(
          {
            error: `Vision API error (${geminiRes.status}) on "${model}"`,
            model,
            details: lastErrorText.slice(0, 400),
          },
          { status: 502 }
        );
      }

      const data = await geminiRes.json();
      const parts = data?.candidates?.[0]?.content?.parts;
      const rawText: string = Array.isArray(parts)
        ? parts
            .map((p: { text?: string }) => (typeof p?.text === 'string' ? p.text : ''))
            .join('\n')
        : '';

      const parsed = extractJsonPayload(rawText);

      const candidateClass = String(parsed.predictedClass || '').trim() as MaterialClassId;
      const predictedClass: MaterialClassId = VALID_CLASSES.includes(candidateClass)
        ? candidateClass
        : 'RIGID_PP_PET';

      const rawConfidence = Number(parsed.confidence);
      const confidence = Number.isFinite(rawConfidence)
        ? Math.min(1, Math.max(0, rawConfidence))
        : 0.5;

      return NextResponse.json({
        predictedClass,
        confidence,
        modelUsed: model,
        isGlossyOrAmbiguousBowl: Boolean(parsed.isGlossyOrAmbiguousBowl),
        reasoning:
          typeof parsed.reasoning === 'string' && parsed.reasoning.trim()
            ? parsed.reasoning.trim()
            : 'Classified via Gemini Vision.',
      });
    }

    return NextResponse.json(
      {
        error: `Vision API error (${lastStatus}) across models [${modelsToTry.join(', ')}]`,
        model: lastModel,
        details: lastErrorText.slice(0, 400),
      },
      { status: 502 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Classification failed' },
      { status: 500 }
    );
  }
}
