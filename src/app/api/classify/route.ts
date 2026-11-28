import { NextRequest, NextResponse } from 'next/server';
import { MATERIALS, type MaterialClassId } from '@/lib/taxonomy';

const VALID_CLASSES = Object.keys(MATERIALS) as MaterialClassId[];

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: 'GEMINI_API_KEY is not configured in .env.local', fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const imageBase64: string | undefined = body?.imageBase64;
    const mimeType: string = body?.mimeType || 'image/jpeg';

    if (!imageBase64) {
      return NextResponse.json({ error: 'Missing imageBase64 payload' }, { status: 400 });
    }

    const model = process.env.GEMINI_VISION_MODEL || 'gemini-2.5-flash';
    const prompt = `You are a waste & packaging classification specialist operating in Accra, Ghana and EU CBAM scrap verification.
Classify the primary item in this photo into EXACTLY ONE of these 11 enum IDs:
${VALID_CLASSES.join(', ')}

Rules:
- EPS_STYROFOAM: expanded polystyrene takeaway pack / foam box.
- RIGID_PP_PET: clear or translucent polypropylene/PET takeaway tub, bottle, or flexible food container.
- LINED_PAPER_CARTON: paperboard food box/cup with glossy wax or thin plastic moisture barrier.
- UNLINED_AGRI_FIBER: matte fibrous bagasse, sugarcane pulp, or plain unlined plant fiber container.
- ALUMINIUM_FOIL_TRAY: disposable foil takeaway pan or bundled clean foil.
- THIN_LDPE_BAG: thin polythene ("rubber") takeaway bag or sachet film.
- REUSABLE_CONTAINER: intact reusable bowl, tiffin, stainless steel, glass, ceramic, or intact melamine tableware.
- BROKEN_MELAMINE_THERMOSET: cracked, chipped, or broken glossy rigid dining plate/bowl (thermoset resin).
- SCRAP_IRON, SCRAP_STEEL, SCRAP_ALUMINIUM: industrial or household scrap metals.

Set "isGlossyOrAmbiguousBowl": true if the item is a rigid, glossy, opaque bowl or plate that could visually confuse melamine thermoset resin with recyclable PP/HDPE plastic.

Return ONLY valid JSON with keys:
{
  "predictedClass": "<ONE_OF_THE_11_IDS>",
  "confidence": 0.0,
  "isGlossyOrAmbiguousBowl": false,
  "reasoning": "<one concise sentence>"
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                { inline_data: { mime_type: mimeType, data: imageBase64 } }
              ]
            }
          ],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1
          }
        })
      }
    );

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: `Vision API error (${geminiRes.status})`, details: errText.slice(0, 300) },
        { status: 502 }
      );
    }

    const data = await geminiRes.json();
    const rawText: string = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    const predictedClass: MaterialClassId = VALID_CLASSES.includes(parsed.predictedClass)
      ? parsed.predictedClass
      : 'RIGID_PP_PET';
    const confidence =
      typeof parsed.confidence === 'number'
        ? Math.min(1, Math.max(0, parsed.confidence))
        : 0.5;

    return NextResponse.json({
      predictedClass,
      confidence,
      isGlossyOrAmbiguousBowl: Boolean(parsed.isGlossyOrAmbiguousBowl),
      reasoning: typeof parsed.reasoning === 'string' ? parsed.reasoning : 'Classified via Gemini Vision.'
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Classification failed' },
      { status: 500 }
    );
  }
}
