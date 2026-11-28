'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Download,
  RefreshCw,
  Wind,
  ShieldCheck,
  Database,
  Layers,
  Activity,
} from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabaseClient';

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

interface BatchSummaryRow {
  batch_short_id: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
  created_at: string;
}

interface AirRow {
  hour_utc: string;
  zone_code: string;
  device_id: string;
  avg_pm25_raw: number;
  avg_pm25_cal: number;
  avg_rh_pct: number;
  avg_temp_c: number;
  sample_count: number;
}

const DEMO_AIR_REPLAY: AirRow[] = [
  {
    hour_utc: '06:00',
    zone_code: 'UG_LEGON',
    device_id: 'ESP32-LEGON-01',
    avg_pm25_raw: 46.2,
    avg_pm25_cal: 24.8,
    avg_rh_pct: 86.4,
    avg_temp_c: 26.1,
    sample_count: 60,
  },
  {
    hour_utc: '12:00',
    zone_code: 'UG_LEGON',
    device_id: 'ESP32-LEGON-01',
    avg_pm25_raw: 28.4,
    avg_pm25_cal: 21.5,
    avg_rh_pct: 64.2,
    avg_temp_c: 31.4,
    sample_count: 60,
  },
  {
    hour_utc: '19:00',
    zone_code: 'UG_LEGON',
    device_id: 'ESP32-LEGON-01',
    avg_pm25_raw: 61.9,
    avg_pm25_cal: 35.1,
    avg_rh_pct: 83.7,
    avg_temp_c: 27.3,
    sample_count: 60,
  },
];

export default function DashboardPage() {
  const [mixRows, setMixRows] = useState<MixRow[]>([]);
  const [batches, setBatches] = useState<BatchSummaryRow[]>([]);
  const [airRows, setAirRows] = useState<AirRow[]>([]);
  const [datasetTotal, setDatasetTotal] = useState<number>(0);

  const [replayMode, setReplayMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    const supabase = getBrowserSupabase();

    try {
      const dsRes = await fetch('/api/dataset', { cache: 'no-store' });
      if (dsRes.ok) {
        const dsJson = await dsRes.json();
        setDatasetTotal(Number(dsJson?.total ?? 0));
      }
    } catch {
      // ignore dataset count failure
    }

    if (supabase) {
      const [mixRes, batchRes, airRes] = await Promise.all([
        supabase.from('v_legon_packaging_mix').select('*'),
        supabase.from('v_batch_audit_summary').select('*').limit(12),
        supabase.from('v_legon_air_hourly').select('*').limit(12),
      ]);

      if (!mixRes.error && mixRes.data) setMixRows(mixRes.data as MixRow[]);
      if (!batchRes.error && batchRes.data) setBatches(batchRes.data as BatchSummaryRow[]);
      if (!airRes.error && airRes.data) setAirRows(airRes.data as AirRow[]);
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const totalScans = mixRows.reduce((acc, r) => acc + Number(r.total_scans || 0), 0);
  const totalVerifiedKg = mixRows.reduce(
    (acc, r) => acc + Number(r.total_verified_kg || 0),
    0
  );
  const verifiedBatchCount = batches.filter((b) => b.status === 'VERIFIED').length;

  // Aggregate by material_class across zones for clean progress bars
  const classTotals = Object.entries(
    mixRows.reduce<Record<string, { scans: number; stream: string; thermalFails: number }>>(
      (acc, r) => {
        const cur = acc[r.material_class] ?? {
          scans: 0,
          stream: r.material_stream,
          thermalFails: 0,
        };
        cur.scans += Number(r.total_scans || 0);
        cur.thermalFails += Number(r.thermal_fail_cnt || 0);
        acc[r.material_class] = cur;
        return acc;
      },
      {}
    )
  ).sort((a, b) => b[1].scans - a[1].scans);

  const displayedAir = replayMode || airRows.length === 0 ? DEMO_AIR_REPLAY : airRows;

  function handleExportCsv() {
    const headers = [
      'zone_code',
      'material_stream',
      'material_class',
      'total_scans',
      'surcharge_low_cnt',
      'surcharge_high_cnt',
      'thermal_fail_cnt',
      'total_est_kg',
      'total_verified_kg',
    ];
    const lines = [
      headers.join(','),
      ...mixRows.map((r) =>
        [
          r.zone_code,
          r.material_stream,
          r.material_class,
          r.total_scans,
          r.surcharge_low_cnt,
          r.surcharge_high_cnt,
          r.thermal_fail_cnt,
          r.total_est_kg,
          r.total_verified_kg,
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ecocycle_pii_free_mix_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl bg-[#193B33] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#AEEDCB]">
              04 • Zero-PII Policy &amp; Physics View
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Impact &amp; Transition Dashboard
            </h1>
            <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/80 sm:text-sm">
              Aggregated district post-Styrofoam mix, two-stage weighbridge tonnage, Phase 2 AI dataset progress, and RH-calibrated PM2.5 telemetry.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#AEEDCB] px-3.5 py-2 text-xs font-bold text-[#193B33] transition hover:bg-white"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
      </section>

      {/* Executive KPI Tiles */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6B65]">
            <Layers className="h-3.5 w-3.5 text-[#306D52]" />
            Total Scans
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#193B33]">{totalScans}</p>
          <p className="mt-0.5 text-[11px] text-[#5C6B65]">Across 11 classes</p>
        </div>

        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6B65]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#306D52]" />
            Verified Mass
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#193B33]">
            {totalVerifiedKg.toFixed(1)}
            <span className="ml-1 text-xs font-semibold text-[#5C6B65]">kg</span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#5C6B65]">Stage-2 hub locked</p>
        </div>

        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6B65]">
            <BarChart3 className="h-3.5 w-3.5 text-[#306D52]" />
            Locked Batches
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#193B33]">
            {verifiedBatchCount}
            <span className="ml-1 text-xs font-semibold text-[#5C6B65]">
              / {batches.length}
            </span>
          </p>
          <p className="mt-0.5 text-[11px] text-[#5C6B65]">Within ±15% check</p>
        </div>

        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#5C6B65]">
            <Database className="h-3.5 w-3.5 text-[#306D52]" />
            AI Dataset
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-[#306D52]">{datasetTotal}</p>
          <p className="mt-0.5 text-[11px] text-[#5C6B65]">Labeled 512px photos</p>
        </div>
      </section>

      {/* Post-Styrofoam Packaging Mix */}
      <section className="rounded-2xl border border-[#D3DBD6] bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold text-[#193B33]">
          Packaging &amp; Material Substitution Mix
        </h2>
        <p className="mt-0.5 text-xs text-[#5C6B65]">
          Aggregated from PII-free zone logs (v_legon_packaging_mix).
        </p>

        {classTotals.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#F4F7F5] p-4 text-center text-xs text-[#5C6B65]">
            No cloud scan aggregates yet—log an item on /scan to populate live mix bars.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {classTotals.map(([cls, info]) => {
              const pct = totalScans > 0 ? Math.round((info.scans / totalScans) * 100) : 0;
              return (
                <div key={cls} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#193B33]">
                      {cls.replaceAll('_', ' ')}
                    </span>
                    <span className="font-semibold text-[#5C6B65]">
                      {info.scans} scans ({pct}%)
                      {info.thermalFails > 0 && (
                        <span className="ml-2 text-amber-700">
                          • {info.thermalFails} leak/soften
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E6ECE8]">
                    <div
                      className={`h-full rounded-full ${
                        info.stream === 'CBAM_SCRAP_METAL'
                          ? 'bg-[#193B33]'
                          : 'bg-[#306D52]'
                      }`}
                      style={{ width: `${Math.max(pct, 4)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Humidity-Calibrated PM2.5 Air Panel */}
      <section className="rounded-2xl border border-[#D3DBD6] bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#193B33] text-[#AEEDCB]">
              <Wind className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-[#193B33]">
                Humidity-Calibrated PM2.5 Baseline
              </h2>
              <p className="text-xs text-[#5C6B65]">
                Corrects coastal Accra hygroscopic bias (75–90% RH) against co-located reference data.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setReplayMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
              replayMode || airRows.length === 0
                ? 'bg-[#193B33] text-[#AEEDCB]'
                : 'bg-[#F4F7F5] text-[#193B33] ring-1 ring-[#D3DBD6]'
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            {airRows.length === 0
              ? 'Co-Location Replay (Demo)'
              : replayMode
                ? 'Showing Replay'
                : 'Preview Co-Location Replay'}
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E6ECE8] text-[11px] uppercase tracking-wider text-[#5C6B65]">
                <th className="py-2 pr-3">Window</th>
                <th className="py-2 pr-3">Node</th>
                <th className="py-2 pr-3">Raw PM2.5</th>
                <th className="py-2 pr-3">RH-Calibrated</th>
                <th className="py-2">Humidity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECE8]">
              {displayedAir.map((row, idx) => (
                <tr key={`${row.device_id}-${idx}`}>
                  <td className="py-2.5 pr-3 font-semibold text-[#193B33]">
                    {row.hour_utc}
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[#5C6B65]">
                    {row.device_id}
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-amber-700">
                    {row.avg_pm25_raw} µg/m³
                  </td>
                  <td className="py-2.5 pr-3 font-extrabold text-[#306D52]">
                    {row.avg_pm25_cal} µg/m³
                  </td>
                  <td className="py-2.5 text-[#5C6B65]">
                    {row.avg_rh_pct}% RH
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Hub Weighbridge Audits */}
      <section className="rounded-2xl border border-[#D3DBD6] bg-white p-5 shadow-sm">
        <h2 className="text-base font-extrabold text-[#193B33]">
          Two-Stage Batch Audit Log
        </h2>
        <p className="mt-0.5 text-xs text-[#5C6B65]">
          Zero personal identities—tracks manifest stream, mass balance, and lock status.
        </p>

        {batches.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[#F4F7F5] p-4 text-center text-xs text-[#5C6B65]">
            No sealed collector batches recorded yet.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6ECE8] text-[11px] uppercase tracking-wider text-[#5C6B65]">
                  <th className="py-2 pr-3">Batch</th>
                  <th className="py-2 pr-3">Stream</th>
                  <th className="py-2 pr-3">Est. kg</th>
                  <th className="py-2 pr-3">Hub kg</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6ECE8]">
                {batches.map((b) => (
                  <tr key={b.batch_short_id}>
                    <td className="py-2.5 pr-3 font-mono font-bold text-[#193B33]">
                      {b.batch_short_id}
                    </td>
                    <td className="py-2.5 pr-3 text-[#5C6B65]">
                      {b.material_stream === 'CBAM_SCRAP_METAL' ? 'CBAM Metal' : 'Plastics'}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#193B33]">
                      {b.est_total_weight_kg}
                    </td>
                    <td className="py-2.5 pr-3 font-semibold text-[#193B33]">
                      {b.verified_batch_kg ?? '—'}
                    </td>
                    <td className="py-2.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          b.status === 'VERIFIED'
                            ? 'bg-[#AEEDCB] text-[#193B33]'
                            : b.status === 'DISCREPANCY_REVIEW'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {b.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
