'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { db } from '@/lib/offlineDb';

interface MixRow {
  zone_code: string;
  material_stream: string;
  material_class: string;
  total_scans: number;
  surcharge_low_cnt: number;
  surcharge_high_cnt: number;
  thermal_fail_cnt: number;
  total_est_kg: number;
  total_verified_kg: number;
}

interface BatchAuditRow {
  batch_short_id: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
}

interface AirRow {
  hour_utc: string;
  zone_code: string;
  device_id: string;
  avg_pm25_raw: number;
  avg_pm25_cal: number;
  avg_rh_pct: number;
  avg_temp_c: number;
}

const DEMO_AIR_REPLAY: AirRow[] = [
  {
    hour_utc: '2026-11-28T06:00:00Z',
    zone_code: 'UG_MAIN_GATE_OKPONGLO',
    device_id: 'ESP32_NODE_01',
    avg_pm25_raw: 64.2,
    avg_pm25_cal: 41.9,
    avg_rh_pct: 84.5,
    avg_temp_c: 27.1
  },
  {
    hour_utc: '2026-11-28T06:00:00Z',
    zone_code: 'UG_PHYSICS_NIGHT_MKT',
    device_id: 'ESP32_NODE_02',
    avg_pm25_raw: 38.6,
    avg_pm25_cal: 23.7,
    avg_rh_pct: 82.0,
    avg_temp_c: 26.8
  }
];

export default function DashboardPage() {
  const [mix, setMix] = useState<MixRow[]>([]);
  const [batches, setBatches] = useState<BatchAuditRow[]>([]);
  const [air, setAir] = useState<AirRow[]>([]);
  const [sourceLabel, setSourceLabel] = useState('Loading...');
  const [replayDemo, setReplayDemo] = useState(false);

  async function loadData() {
    const configured =
      Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
      !process.env.NEXT_PUBLIC_SUPABASE_URL?.includes('placeholder');

    if (configured) {
      const [mixRes, batchRes, airRes] = await Promise.all([
        supabase.from('v_legon_packaging_mix').select('*'),
        supabase.from('v_batch_audit_summary').select('*'),
        supabase.from('v_legon_air_hourly').select('*')
      ]);

      if (!mixRes.error && mixRes.data) {
        setMix(mixRes.data as MixRow[]);
        setBatches((batchRes.data as BatchAuditRow[]) || []);
        setAir((airRes.data as AirRow[]) || []);
        setSourceLabel('Live Supabase Views (Zero PII)');
        return;
      }
    }

    // Offline / pre-Supabase fallback using local Dexie IndexedDB
    const localEvents = await db.waste_events.toArray();
    const grouped = new Map<string, MixRow>();
    for (const ev of localEvents) {
      const key = `${ev.zone_code}__${ev.material_class}`;
      const cur = grouped.get(key) || {
        zone_code: ev.zone_code,
        material_stream: ev.material_stream,
        material_class: ev.material_class,
        total_scans: 0,
        surcharge_low_cnt: 0,
        surcharge_high_cnt: 0,
        thermal_fail_cnt: 0,
        total_est_kg: 0,
        total_verified_kg: 0
      };
      cur.total_scans += 1;
      if (ev.surcharge_bucket === 'LOW') cur.surcharge_low_cnt += 1;
      if (ev.surcharge_bucket === 'HIGH') cur.surcharge_high_cnt += 1;
      if (ev.thermal_integrity === 'SOFTENED_OR_LEAKED') cur.thermal_fail_cnt += 1;
      cur.total_est_kg += ev.est_weight_kg;
      cur.total_verified_kg += ev.i_hub_verified ? ev.allocated_verified_kg || 0 : 0;
      grouped.set(key, cur);
    }

    const localBatches = await db.collector_batches.toArray();
    setMix(Array.from(grouped.values()));
    setBatches(
      localBatches.map((b) => ({
        batch_short_id: b.batch_uuid.slice(0, 8),
        material_stream: b.material_stream,
        zone_code: b.zone_code,
        status: b.status,
        est_total_weight_kg: b.est_total_weight_kg,
        verified_batch_kg: b.verified_batch_kg,
        discrepancy_pct: b.discrepancy_pct
      }))
    );
    setSourceLabel('Local Offline Preview (Connect Supabase for multi-device aggregation)');
  }

  useEffect(() => {
    loadData();
  }, []);

  function downloadCsv() {
    const header = 'zone_code,material_stream,material_class,total_scans,surcharge_low,surcharge_high,thermal_fail,est_kg,verified_kg';
    const lines = mix.map(
      (r) =>
        `${r.zone_code},${r.material_stream},${r.material_class},${r.total_scans},${r.surcharge_low_cnt},${r.surcharge_high_cnt},${r.thermal_fail_cnt},${r.total_est_kg},${r.total_verified_kg}`
    );
    const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecocycle_pii_free_transition_audit.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  const totalScans = mix.reduce((s, r) => s + r.total_scans, 0);
  const thermalFails = mix.reduce((s, r) => s + r.thermal_fail_cnt, 0);
  const melamineBlocked = mix
    .filter((r) => r.material_class === 'BROKEN_MELAMINE_THERMOSET')
    .reduce((s, r) => s + r.total_scans, 0);
  const verifiedCbamKg = mix
    .filter((r) => r.material_stream === 'CBAM_SCRAP_METAL')
    .reduce((s, r) => s + Number(r.total_verified_kg), 0);

  const displayedAir = air.length > 0 ? air : replayDemo ? DEMO_AIR_REPLAY : [];

  return (
    <main className="mx-auto max-w-3xl p-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold">EPA &amp; Physics Transition Dashboard</h1>
          <p className="text-xs text-gray-600">{sourceLabel}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={downloadCsv} className="rounded border px-3 py-1.5 text-xs font-semibold">
            Export PII-Free CSV
          </button>
          <Link href="/" className="rounded border px-3 py-1.5 text-xs font-semibold">
            Home
          </Link>
        </div>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-lg border p-3">
          <p className="text-xs text-gray-500">Total Zone Scans</p>
          <p className="text-xl font-bold">{totalScans}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-gray-500">Thermal / Leak Fails</p>
          <p className="text-xl font-bold text-amber-700">{thermalFails}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-gray-500">Broken Melamine Blocked</p>
          <p className="text-xl font-bold text-red-700">{melamineBlocked}</p>
        </div>
        <div className="rounded-lg border p-3">
          <p className="text-xs text-gray-500">Verified CBAM Scrap</p>
          <p className="text-xl font-bold text-emerald-700">{verifiedCbamKg.toFixed(1)} kg</p>
        </div>
      </div>

      {/* 1. Packaging & Stream Mix */}
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="text-sm font-bold">1. Zone Material Mix &amp; Post-Styrofoam Signals</h2>
        {mix.length === 0 ? (
          <p className="text-xs text-gray-500">No scans recorded yet. Capture an item in /scan first.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-1.5">Zone</th>
                  <th>Class</th>
                  <th>Scans</th>
                  <th>1-2 / 3+ GHS</th>
                  <th>Leaked</th>
                  <th>Verified kg</th>
                </tr>
              </thead>
              <tbody>
                {mix.map((r, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="py-1.5 font-mono">{r.zone_code}</td>
                    <td>{r.material_class}</td>
                    <td>{r.total_scans}</td>
                    <td>{r.surcharge_low_cnt} / {r.surcharge_high_cnt}</td>
                    <td>{r.thermal_fail_cnt}</td>
                    <td>{Number(r.total_verified_kg).toFixed(1)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 2. Stage-2 Weighbridge Manifest Audit */}
      <section className="rounded-lg border p-4 space-y-2">
        <h2 className="text-sm font-bold">2. Two-Stage Weighbridge Manifests (Plastic vs. CBAM Metal)</h2>
        {batches.length === 0 ? (
          <p className="text-xs text-gray-500">No collector batches logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-1.5">Manifest</th>
                  <th>Stream</th>
                  <th>Status</th>
                  <th>Est kg</th>
                  <th>Scale kg</th>
                  <th>Diff %</th>
                </tr>
              </thead>
              <tbody>
                {batches.map((b, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="py-1.5 font-mono">{b.batch_short_id}</td>
                    <td>{b.material_stream}</td>
                    <td className="font-semibold">{b.status}</td>
                    <td>{b.est_total_weight_kg}</td>
                    <td>{b.verified_batch_kg ?? '—'}</td>
                    <td>{b.discrepancy_pct !== null ? `${b.discrepancy_pct}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* 3. Humidity-Calibrated PM2.5 Panel */}
      <section className="rounded-lg border p-4 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold">3. Humidity-Calibrated Ambient PM2.5 (PMS5003 + BME280/SHT31)</h2>
          {air.length === 0 && (
            <button
              onClick={() => setReplayDemo((v) => !v)}
              className="rounded border px-2 py-1 text-xs"
            >
              {replayDemo ? 'Hide Replay' : 'Preview Co-Location Replay'}
            </button>
          )}
        </div>
        {displayedAir.length === 0 ? (
          <p className="text-xs text-gray-500">
            Waiting for ESP32 telemetry on POST /api/ingest/air (toggle Preview Replay for demo data).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-gray-500">
                  <th className="py-1.5">Zone</th>
                  <th>Node</th>
                  <th>Raw PM2.5</th>
                  <th>RH-Cal PM2.5</th>
                  <th>RH %</th>
                  <th>Temp °C</th>
                </tr>
              </thead>
              <tbody>
                {displayedAir.map((a, idx) => (
                  <tr key={idx} className="border-b">
                    <td className="py-1.5 font-mono">{a.zone_code}</td>
                    <td>{a.device_id}</td>
                    <td className="text-gray-500">{a.avg_pm25_raw} µg/m³</td>
                    <td className="font-bold text-emerald-800">{a.avg_pm25_cal} µg/m³</td>
                    <td>{a.avg_rh_pct}%</td>
                    <td>{a.avg_temp_c}°C</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
