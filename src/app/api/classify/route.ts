import { NextRequest, NextResponse } from 'next/server';
import {
  AUTO_CLASSES,
  HOUSEHOLD_CLASSES,
  MATERIALS,
  needsHazardCheck,
  type IdentifierType,
  type MaterialClassId,
  type ScanMode,
} from '@/lib/taxonomy';

const VALID_IDENTIFIER_TYPES: IdentifierType[] = [
  'EU_BATTERY_QR',
  'DOT_TYRE_CODE',
  'OEM_DATAMATRIX',
  'VIN_BARCODE',
  'GS1_603_EAN13',
  'VISUAL_ONLY',
];

const DEFAULT_MODEL_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-3.6-flash',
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

function buildHouseholdPrompt(): string {
  return `You are a waste & packaging classification specialist operating in Accra, Ghana and EU CBAM scrap verification.
Classify the primary item in this photo into EXACTLY ONE of these 17 enum IDs:
${HOUSEHOLD_CLASSES.join(', ')}

Rules:
- EPS_STYROFOAM: expanded polystyrene takeaway pack / foam box.
- RIGID_PP_PET: clear, translucent, or flexible polypropylene/PET/HDPE takeaway tub, drink bottle, or plastic food container.
- LINED_PAPER_CARTON: paperboard food box/cup with glossy wax or thin plastic moisture barrier.
- UNLINED_AGRI_FIBER: matte fibrous bagasse, sugarcane pulp, or plain unlined plant fiber container.
- NATURAL_LEAF_LINER: fresh plantain or waakye leaf lining a meal or clay asanka bowl.
- COCONUT_HUSK_BRIQUETTE: dry coconut husks, shells, or pressed coconut briquette feedstock.
- PALM_KERNEL_SHELL: hard dark-brown/black cracked oil-palm nut shells (PKS) from palm oil mills for high-heat briquettes or biochar.
- PALM_EFB_FIBER: fibrous stripped oil-palm empty fruit bunches (EFB) used for molded unlined post-Styrofoam takeaway pulp or briquettes.
- GLASS_BOTTLE_CULLET: whole or broken glass beverage/beer/sobolo bottles, jars, or glass shards/cullet (advise crate return, terrazzo granulation, or gloved safety if used on cemented walls).
- RESPONSIBLE_TIMBER_KRAFT: kraft paper takeaway bags, cardboard food boxes, wooden cutlery, or timber food crates (FLEGT-VPA / FSC legal timber alternatives to polythene rubber).
Recognize Ghanaian market packaging terms when visible or described: "rubber" / "polythene bags bundle", size tiers ("margarine", "half", "olonka", "apapaye"), and bulk units ("bundle", "sack", "bay").
- ALUMINIUM_FOIL_TRAY: disposable foil takeaway pan or bundled clean foil.
- THIN_LDPE_BAG: thin polythene ("rubber") takeaway bag or sachet water film.
- REUSABLE_CONTAINER: intact reusable bowl, mug, tiffin, stainless steel, glass, glazed/unglazed ceramic, porcelain, or intact melamine tableware.
- BROKEN_MELAMINE_THERMOSET: cracked, chipped, or broken glossy rigid dining plate/bowl/mug (melamine thermoset resin or broken non-recyclable ceramic dishware - never dispatch as recyclable plastic; state clearly in reasoning if ceramic).
- SCRAP_IRON, SCRAP_STEEL, SCRAP_ALUMINIUM: industrial or household scrap metals.

Set "isGlossyOrAmbiguousBowl": true if the item is a rigid, glossy, opaque bowl, mug, or plate where ceramic, melamine thermoset resin, and thick recyclable PP/HDPE plastic could visually confuse a 2D camera.

Return ONLY valid JSON with keys:
{
  "predictedClass": "<ONE_OF_THE_17_IDS>",
  "confidence": 0.0,
  "isGlossyOrAmbiguousBowl": false,
  "reasoning": "<one concise sentence naming the detected material, e.g. ceramic, melamine, PET, etc.>"
}`;
}

function buildAutoPrompt(scannedCode?: string | null, vehicleVin?: string | null): string {
  const contextLines: string[] = [];
  if (scannedCode) contextLines.push(`- Pre-decoded barcode/QR string: "${scannedCode}"`);
  if (vehicleVin) contextLines.push(`- Active dismantling session VIN: "${vehicleVin}"`);
  const contextBlock = contextLines.length
    ? `\nAdditional device context:\n${contextLines.join('\n')}\n`
    : '';

  return `You are an automotive dismantling, tyre, battery, and EU CBAM scrap-metal specialist operating in Accra, Ghana (e.g., Abossey Okai / fleet depots) and aligned with EU Battery Regulation 2023/1542 and EU ELV Regulation 2026/1738.
${contextBlock}
Classify the primary automotive component in this photo into EXACTLY ONE of these enum IDs:
${AUTO_CLASSES.join(', ')}

Rules:
- AUTO_BATTERY_ULAB_12V: 12V lead-acid / AGM / EFB combustion starter (SLI) battery. Extract casing label, voltage/Ah, or EU QR code. Set "hazardFlag": true if casing looks cracked, corroded, leaking acid, or missing caps.
- AUTO_BATTERY_LI_EV: EV, hybrid, e-bike, or industrial lithium-ion/LFP/NMC battery pack or module. Set "hazardFlag": true if dented, scorched, or swollen.
- AUTO_TYRE_CAR_FLEET: car, trotro, van, or truck tyre. Attempt OCR on the sidewall DOT/TIN code, tyre size (e.g. "205/55R16"), and 4-digit manufacturing week/year (e.g. "3421"). Note whether sidewall looks retreadable or shred-only in assetMetadata.
- AUTO_RIM_ALUMINIUM: alloy wheel rim (set alloyOrGrade to "AL_CAST" or "AL_WROUGHT").
- AUTO_ENGINE_BLOCK_METAL: cast aluminium or cast iron engine block, cylinder head, transmission housing, or radiator (set alloyOrGrade to "AL_CAST", "FE_CAST", or "CU_AL_RAD").
- AUTO_STEEL_CHASSIS_ROTOR: steel brake rotor, suspension arm, exhaust pipe, body panel, or steel rim (set alloyOrGrade to "FE_LOW_CU" or "FE_MIXED").
- AUTO_BUMPER_POLYMER: car bumper, grille, mirror housing, or fluid tank. Attempt OCR on molded polymer codes like ">PP-EPDM<", ">ABS<", ">HDPE<".
- SCRAP_IRON, SCRAP_STEEL, SCRAP_ALUMINIUM: loose/unidentified automotive metal scrap.

Choose "identifierType" strictly from:
${VALID_IDENTIFIER_TYPES.join(', ')}

Return ONLY valid JSON with keys:
{
  "predictedClass": "<ONE_OF_THE_AUTO_IDS>",
  "confidence": 0.0,
  "assetIdentifier": "<DOT/TIN code, EU Battery QR URI, OEM DataMatrix/part number, or null if none readable>",
  "identifierType": "<EU_BATTERY_QR | DOT_TYRE_CODE | OEM_DATAMATRIX | VIN_BARCODE | VISUAL_ONLY>",
  "alloyOrGrade": "<e.g. ULAB_12V, LFP_EV, AL_CAST, AL_WROUGHT, FE_LOW_CU, PP-EPDM, or null>",
  "hazardFlag": false,
  "assetMetadata": {
    "tyreSize": null,
    "dotWeekYear": null,
    "retreadable": null,
    "batteryCapacityAhOrKwh": null,
    "copperWiringPresent": null
  },
  "reasoning": "<one concise sentence naming the detected part, any readable code/marking, and key sorting advice>"
}`;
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
    const mode: ScanMode = body?.mode === 'auto' ? 'auto' : 'household';
    const scannedCode: string | null =
      typeof body?.scannedCode === 'string' && body.scannedCode.trim()
        ? body.scannedCode.trim()
        : null;
    const vehicleVin: string | null =
      typeof body?.vehicleVin === 'string' && body.vehicleVin.trim()
        ? body.vehicleVin.trim().toUpperCase()
        : null;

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

    const prompt =
      mode === 'auto'
        ? buildAutoPrompt(scannedCode, vehicleVin)
        : buildHouseholdPrompt();

    const allowedClasses = mode === 'auto' ? AUTO_CLASSES : HOUSEHOLD_CLASSES;
    const fallbackClass: MaterialClassId =
      mode === 'auto' ? 'AUTO_STEEL_CHASSIS_ROTOR' : 'RIGID_PP_PET';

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
        if (geminiRes.status === 404 || geminiRes.status === 503 || geminiRes.status === 429) {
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
      const predictedClass: MaterialClassId = allowedClasses.includes(candidateClass)
        ? candidateClass
        : fallbackClass;

      const rawConfidence = Number(parsed.confidence);
      const confidence = Number.isFinite(rawConfidence)
        ? Math.min(1, Math.max(0, rawConfidence))
        : 0.5;

      const reasoning =
        typeof parsed.reasoning === 'string' && parsed.reasoning.trim()
          ? parsed.reasoning.trim()
          : 'Classified via Gemini Vision.';

      if (mode === 'household') {
        return NextResponse.json({
          mode: 'household',
          predictedClass,
          stream: MATERIALS[predictedClass].stream,
          confidence,
          modelUsed: model,
          isGlossyOrAmbiguousBowl: Boolean(parsed.isGlossyOrAmbiguousBowl),
          reasoning,
        });
      }

      const rawIdentifier =
        typeof parsed.assetIdentifier === 'string' && parsed.assetIdentifier.trim()
          ? parsed.assetIdentifier.trim()
          : scannedCode;

      const candidateIdType = String(parsed.identifierType || '').trim() as IdentifierType;
      const identifierType: IdentifierType = VALID_IDENTIFIER_TYPES.includes(candidateIdType)
        ? candidateIdType
        : rawIdentifier
          ? 'OEM_DATAMATRIX'
          : 'VISUAL_ONLY';

      const alloyOrGrade =
        typeof parsed.alloyOrGrade === 'string' && parsed.alloyOrGrade.trim()
          ? parsed.alloyOrGrade.trim()
          : null;

      const modelHazardFlag = Boolean(parsed.hazardFlag);
      const assetMetadata =
        parsed.assetMetadata &&
        typeof parsed.assetMetadata === 'object' &&
        !Array.isArray(parsed.assetMetadata)
          ? (parsed.assetMetadata as Record<string, unknown>)
          : {};

      return NextResponse.json({
        mode: 'auto',
        predictedClass,
        stream: MATERIALS[predictedClass].stream,
        confidence,
        modelUsed: model,
        isGlossyOrAmbiguousBowl: false,
        vehicleVin,
        assetIdentifier: rawIdentifier,
        identifierType,
        alloyOrGrade,
        hazardFlag: modelHazardFlag,
        needsHazardCheck: needsHazardCheck(predictedClass, modelHazardFlag),
        assetMetadata,
        reasoning,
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