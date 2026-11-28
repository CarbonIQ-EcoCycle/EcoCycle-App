import { createHash } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return NextResponse.json(
      { error: 'Supabase service credentials not configured on server' },
      { status: 503 }
    );
  }

  const rawDeviceKey = req.headers.get('x-device-key');
  if (!rawDeviceKey) {
    return NextResponse.json({ error: 'Missing x-device-key header' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { event_uuid, device_id, pm25_raw, rh_pct, temp_c, recorded_at } = body ?? {};

    if (
      !event_uuid ||
      !device_id ||
      typeof pm25_raw !== 'number' ||
      typeof rh_pct !== 'number' ||
      typeof temp_c !== 'number'
    ) {
      return NextResponse.json(
        { error: 'Required fields: event_uuid, device_id, pm25_raw, rh_pct, temp_c' },
        { status: 400 }
      );
    }

    const admin = createClient(supabaseUrl, serviceKey);
    const providedHash = createHash('sha256').update(rawDeviceKey).digest('hex');

    const { data: device, error: devErr } = await admin
      .from('devices')
      .select('device_id, zone_code, key_hash_sha256, cal_a, cal_b, cal_c, active')
      .eq('device_id', device_id)
      .single();

    if (devErr || !device || !device.active || device.key_hash_sha256 !== providedHash) {
      return NextResponse.json({ error: 'Invalid or inactive device credentials' }, { status: 403 });
    }

    // Humidity-aware calibration: PM2.5_cal = max(0, a * PM2.5_raw + b * RH + c)
    const pm25_cal = Number(
      Math.max(0, Number(device.cal_a) * pm25_raw + Number(device.cal_b) * rh_pct + Number(device.cal_c)).toFixed(2)
    );

    const { error: insErr } = await admin.from('air_readings').upsert(
      {
        event_uuid,
        device_id: device.device_id,
        zone_code: device.zone_code,
        pm25_raw,
        rh_pct,
        temp_c,
        pm25_cal,
        recorded_at: recorded_at || new Date().toISOString()
      },
      { onConflict: 'event_uuid', ignoreDuplicates: true }
    );

    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, event_uuid, pm25_raw, pm25_cal });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Telemetry ingest failed' },
      { status: 500 }
    );
  }
}
