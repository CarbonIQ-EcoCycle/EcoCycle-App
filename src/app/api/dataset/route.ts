import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { MATERIALS, type MaterialClassId } from '@/lib/taxonomy';

export const runtime = 'nodejs';

const VALID_CLASSES = Object.keys(MATERIALS) as MaterialClassId[];
const BUCKET_NAME = 'training-dataset';
const TARGET_PER_CLASS = 300;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function stripBase64Prefix(input: string): string {
  const commaIdx = input.indexOf(',');
  if (input.startsWith('data:') && commaIdx !== -1) {
    return input.slice(commaIdx + 1).trim();
  }
  return input.trim();
}

export async function GET() {
  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json({
      configured: false,
      total: 0,
      corrected: 0,
      targetPerClass: TARGET_PER_CLASS,
      byClass: {} as Record<string, number>,
    });
  }

  try {
    const { data, error } = await supabase
      .from('ml_training_samples')
      .select('user_final_class, was_corrected');

    if (error) {
      return NextResponse.json(
        {
          configured: true,
          setupNeeded: true,
          error: error.message,
          total: 0,
          corrected: 0,
          targetPerClass: TARGET_PER_CLASS,
          byClass: {} as Record<string, number>,
        },
        { status: 200 }
      );
    }

    const byClass: Record<string, number> = {};
    for (const cls of VALID_CLASSES) {
      byClass[cls] = 0;
    }

    let corrected = 0;
    for (const row of data ?? []) {
      const cls = String(row.user_final_class || '');
      byClass[cls] = (byClass[cls] ?? 0) + 1;
      if (row.was_corrected) corrected += 1;
    }

    return NextResponse.json({
      configured: true,
      setupNeeded: false,
      total: data?.length ?? 0,
      corrected,
      targetPerClass: TARGET_PER_CLASS,
      byClass,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to load dataset stats' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const supabase = getAdminClient();
  if (!supabase) {
    return NextResponse.json(
      { error: 'Supabase service credentials are not configured on the server' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const rawThumb = typeof body?.thumbnailBase64 === 'string' ? body.thumbnailBase64 : '';
    const userFinalClass = String(body?.userFinalClass || '').trim() as MaterialClassId;

    if (!rawThumb) {
      return NextResponse.json({ error: 'Missing thumbnailBase64' }, { status: 400 });
    }
    if (!VALID_CLASSES.includes(userFinalClass)) {
      return NextResponse.json(
        { error: `Invalid userFinalClass: ${userFinalClass}` },
        { status: 400 }
      );
    }

    const cleanBase64 = stripBase64Prefix(rawThumb);
    const buffer = Buffer.from(cleanBase64, 'base64');

    if (buffer.byteLength === 0 || buffer.byteLength > 1_500_000) {
      return NextResponse.json(
        { error: 'Thumbnail must be a non-empty JPEG under 1.5 MB' },
        { status: 400 }
      );
    }

    const rawUuid = typeof body?.eventUuid === 'string' ? body.eventUuid.trim() : '';
    const eventUuid = UUID_REGEX.test(rawUuid) ? rawUuid : crypto.randomUUID();
    const datePrefix = new Date().toISOString().slice(0, 10);
    const storagePath = `${userFinalClass}/${datePrefix}_${eventUuid}.jpg`;

    const { error: uploadError } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(storagePath, buffer, {
        contentType: 'image/jpeg',
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Storage upload failed: ${uploadError.message}` },
        { status: 502 }
      );
    }

    const aiPredictedClass =
      typeof body?.aiPredictedClass === 'string' && body.aiPredictedClass.trim()
        ? body.aiPredictedClass.trim()
        : null;

    const rawConfidence = Number(body?.aiConfidence);
    const aiConfidence =
      Number.isFinite(rawConfidence) && rawConfidence >= 0 && rawConfidence <= 1
        ? Number(rawConfidence.toFixed(4))
        : null;

    const wasCorrected =
      aiPredictedClass !== null && aiPredictedClass !== userFinalClass;

    const { error: dbError } = await supabase
      .from('ml_training_samples')
      .upsert(
        {
          event_uuid: eventUuid,
          storage_path: storagePath,
          ai_predicted_class: aiPredictedClass,
          ai_confidence: aiConfidence,
          ai_model:
            typeof body?.aiModel === 'string' && body.aiModel.trim()
              ? body.aiModel.trim()
              : null,
          user_final_class: userFinalClass,
          was_corrected: wasCorrected,
          disambiguation_triggered: Boolean(body?.disambiguationTriggered),
          zone_code:
            typeof body?.zoneCode === 'string' && body.zoneCode.trim()
              ? body.zoneCode.trim()
              : null,
          surcharge_bucket:
            typeof body?.surchargeBucket === 'string' && body.surchargeBucket.trim()
              ? body.surchargeBucket.trim()
              : null,
          thermal_integrity:
            typeof body?.thermalIntegrity === 'string' && body.thermalIntegrity.trim()
              ? body.thermalIntegrity.trim()
              : null,
        },
        { onConflict: 'event_uuid' }
      );

    if (dbError) {
      return NextResponse.json(
        { error: `Metadata save failed: ${dbError.message}` },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      eventUuid,
      storagePath,
      wasCorrected,
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Dataset save failed' },
      { status: 500 }
    );
  }
}
