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
  FileJson,
  Scale,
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

interface BatchAuditRow {
  batch_short_id: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
  hub_verified_at: string | null;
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

interface CbamProvenanceRow {
  batch_uuid: string;
  origin_zone_gh: string;
  metal_category: string;
  scrap_origin_type: string;
  downstream_cn_code: string;
  receiving_facility_name: string;
  receiving_facility_country: string;
  weighbridge_ticket_ref: string;
  scale_calibration_date: string | null;
  collector_est_kg: number;
  gross_weighbridge_kg: number;
  impurity_deduction_pct: number;
  net_verified_metal_kg: number;
  discrepancy_pct: number | null;
  hub_verified_at: string;
  record_sha256: string;
  compliance_boundary: string;
}

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<'epa' | 'cbam'>('epa');
  const [mixRows, setMixRows] = useState<MixRow[]>([]);
  const [batchRows, setBatchRows] = useState<BatchAuditRow[]>([]);
  const [airRows, setAirRows] = useState<AirRow[]>([]);
  const [cbamRows, setCbamRows] = useState<CbamProvenanceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errMsg, setErrMsg] = useState('');

  const loadAll = useCallback(async () => {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrMsg('');

    const [mixRes, batchRes, airRes, cbamRes] = await Promise.all([
      supabase.from('v_legon_packaging_mix').select('*'),
      supabase.from('v_batch_audit_summary').select('*').limit(25),
      supabase.from('v_legon_air_hourly').select('*').limit(24),
      supabase.from('v_cbam_scrap_provenance').select('*').order('hub_verified_at', { ascending: false }),
    ]);

    if (mixRes.data) setMixRows(mixRes.data as MixRow[]);
    if (batchRes.data) setBatchRows(batchRes.data as BatchAuditRow[]);
    if (airRes.data) setAirRows(airRes.data as AirRow[]);
    if (cbamRes.data) setCbamRows(cbamRes.data as CbamProvenanceRow[]);

    const firstErr = mixRes.error || batchRes.error || airRes.error || cbamRes.error;
    if (firstErr) {
      setErrMsg(`Partial query notice: ${firstErr.message}`);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const totalScans = mixRows.reduce((acc, r) => acc + Number(r.total_scans || 0), 0);
  const totalThermalFail = mixRows.reduce((acc, r) => acc + Number(r.thermal_fail_cnt || 0), 0);
  const totalVerifiedLocalKg = mixRows.reduce((acc, r) => acc + Number(r.total_verified_kg || 0), 0);

  const totalCbamNetKg = cbamRows.reduce((acc, r) => acc + Number(r.net_verified_metal_kg || 0), 0);
  const totalCbamGrossKg = cbamRows.reduce((acc, r) => acc + Number(r.gross_weighbridge_kg || 0), 0);

  function exportEpaCsv() {
    const header =
      'zone_code,material_stream,material_class,total_scans,surcharge_low_cnt,surcharge_high_cnt,thermal_fail_cnt,total_est_kg,total_verified_kg\n';
    const body = mixRows
      .map((r) =>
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
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecocycle_ghana_epa_packaging_mix.csv';
    a.click();
  }

  function exportCbamCsv() {
    const header =
      'batch_uuid,origin_zone_gh,metal_category,scrap_origin_type,downstream_cn_code,receiving_facility_name,receiving_facility_country,weighbridge_ticket_ref,scale_calibration_date,collector_est_kg,gross_weighbridge_kg,impurity_deduction_pct,net_verified_metal_kg,discrepancy_pct,hub_verified_at,record_sha256,compliance_boundary\n';
    const body = cbamRows
      .map((r) =>
        [
          r.batch_uuid,
          r.origin_zone_gh,
          r.metal_category,
          r.scrap_origin_type,
          r.downstream_cn_code,
          `"${r.receiving_facility_name.replace(/"/g, '""')}"`,
          r.receiving_facility_country,
          `"${r.weighbridge_ticket_ref.replace(/"/g, '""')}"`,
          r.scale_calibration_date ?? '',
          r.collector_est_kg,
          r.gross_weighbridge_kg,
          r.impurity_deduction_pct,
          r.net_verified_metal_kg,
          r.discrepancy_pct ?? '',
          r.hub_verified_at,
          r.record_sha256,
          r.compliance_boundary,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecocycle_cbam_secondary_metals_pre_audit.csv';
    a.click();
  }

  function exportCbamJson() {
    const payload = {
      schema: 'ecocycle.cbam.secondary_metals.pre_audit.v1',
      generated_at_utc: new Date().toISOString(),
      regulatory_boundary:
        'Structured pre-audit chain-of-custody evidence for secondary iron/steel and aluminium scrap only. Plastics and food packaging are excluded. Official verification remains the responsibility of EU/UK accredited verifiers and authorized CBAM declarants.',
      verified_batch_count: cbamRows.length,
      total_net_verified_metal_kg: Number(totalCbamNetKg.toFixed(2)),
      batches: cbamRows,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ecocycle_cbam_dpp_provenance.json';
    a.click();
  }

  return (
    <div className="space-y-6">
      {/* Top Dual-Track Header */}
      <section className="rounded-2xl bg-[#193B33] text-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#306D52] px-2.5 py-0.5 text-[11px] font-semibold text-[#AEEDCB]">
              <Database className="h-3.5 w-3.5" />
              Zero-PII Public Audit Views &middot; Live Supabase
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              Dual-Track Impact &amp; Provenance Ledger
            </h1>
            <p className="text-xs text-white/80 max-w-2xl">
              Strict regulatory separation: domestic packaging &amp; ambient PM2.5 telemetry stay isolated for Ghana EPA, while EU/UK CBAM tracks verified secondary iron, steel, and aluminium scrap only.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Live Data
          </button>
        </div>

        {/* Strict Track Switcher */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveTab('epa')}
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-bold transition border ${
              activeTab === 'epa'
                ? 'bg-[#AEEDCB] text-[#193B33] border-[#AEEDCB]'
                : 'bg-white/5 text-white border-white/15 hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 shrink-0" />
              Track 1: Ghana EPA &middot; Packaging &amp; PM2.5 (Non-CBAM)
            </span>
            <span className="font-mono text-[11px] opacity-80">{totalScans} scans</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cbam')}
            className={`flex items-center justify-between rounded-xl px-4 py-3 text-left text-xs font-bold transition border ${
              activeTab === 'cbam'
                ? 'bg-[#FFCC00] text-[#0B1B36] border-[#FFCC00]'
                : 'bg-white/5 text-white border-white/15 hover:bg-white/10'
            }`}
          >
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              Track 2: EU / UK CBAM &middot; Secondary Metals Provenance
            </span>
            <span className="font-mono text-[11px] opacity-80">{cbamRows.length} batches</span>
          </button>
        </div>
      </section>

      {errMsg && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
          {errMsg}
        </div>
      )}

      {/* TRACK 1: GHANA EPA PACKAGING & AMBIENT PM2.5 */}
      {activeTab === 'epa' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-[#D6E3DC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#193B33]">{totalScans}</div>
              <div className="text-xs text-[#4A635C]">Downstream Packaging Scans</div>
            </div>
            <div className="rounded-2xl border border-[#D6E3DC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#306D52]">{totalVerifiedLocalKg.toFixed(1)} kg</div>
              <div className="text-xs text-[#4A635C]">Hub-Verified Recovery Mass</div>
            </div>
            <div className="rounded-2xl border border-[#D6E3DC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#C65B3A]">{totalThermalFail}</div>
              <div className="text-xs text-[#4A635C]">Hot-Food Leak / Soften Flags</div>
            </div>
          </div>

          {/* Packaging Mix Table */}
          <section className="rounded-2xl border border-[#D6E3DC] bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#193B33] flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#306D52]" />
                UG Legon &amp; Accra Packaging Transition Mix (v_legon_packaging_mix)
              </h2>
              <button
                type="button"
                onClick={exportEpaCsv}
                disabled={mixRows.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#D6E3DC] px-3 py-1.5 text-xs font-bold text-[#193B33] hover:bg-[#F4F7F5] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export EPA CSV
              </button>
            </div>

            {loading ? (
              <p className="text-xs text-[#4A635C]">Loading packaging audits...</p>
            ) : mixRows.length === 0 ? (
              <p className="text-xs text-[#4A635C] py-4">
                No scans logged in <span className="font-mono">waste_events</span> yet. Submissions from <span className="font-mono">/scan</span> appear here automatically with zero personal identifiers.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#D6E3DC] text-[#4A635C]">
                      <th className="py-2 pr-3">Zone</th>
                      <th className="py-2 pr-3">Class</th>
                      <th className="py-2 pr-3">Stream</th>
                      <th className="py-2 pr-3 text-right">Scans</th>
                      <th className="py-2 pr-3 text-right">Surcharge 3+ GHS</th>
                      <th className="py-2 pr-3 text-right">Leaked</th>
                      <th className="py-2 text-right">Verified kg</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mixRows.map((r, i) => (
                      <tr key={`${r.zone_code}-${r.material_class}-${i}`} className="border-b border-[#EEF6F2]">
                        <td className="py-2 pr-3 font-medium">{r.zone_code}</td>
                        <td className="py-2 pr-3 font-mono">{r.material_class}</td>
                        <td className="py-2 pr-3 text-[11px] text-[#4A635C]">{r.material_stream}</td>
                        <td className="py-2 pr-3 text-right font-mono font-bold">{r.total_scans}</td>
                        <td className="py-2 pr-3 text-right font-mono">{r.surcharge_high_cnt}</td>
                        <td className="py-2 pr-3 text-right font-mono text-[#C65B3A]">{r.thermal_fail_cnt}</td>
                        <td className="py-2 text-right font-mono font-bold text-[#306D52]">
                          {Number(r.total_verified_kg).toFixed(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Ambient PM2.5 + Batch Summary */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-2xl border border-[#D6E3DC] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#193B33] flex items-center gap-2">
                <Wind className="h-4 w-4 text-[#306D52]" />
                Humidity-Calibrated Ambient PM2.5 (v_legon_air_hourly)
              </h2>
              {airRows.length === 0 ? (
                <p className="text-xs text-[#4A635C]">
                  No ESP32 PMS5003 + BME280/SHT31 telemetry ingested yet. Hourly calibrated readings appear automatically once stationary campus nodes post to <span className="font-mono">/api/ingest/air</span>.
                </p>
              ) : (
                <div className="space-y-2">
                  {airRows.slice(0, 8).map((a, idx) => (
                    <div
                      key={`${a.device_id}-${a.hour_utc}-${idx}`}
                      className="rounded-xl bg-[#F4F7F5] border border-[#D6E3DC] p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-[#193B33]">{a.zone_code} ({a.device_id})</div>
                        <div className="text-[11px] text-[#4A635C] font-mono">
                          RH {a.avg_rh_pct}% &middot; {a.avg_temp_c}C &middot; n={a.sample_count}
                        </div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold text-[#306D52]">{a.avg_pm25_cal} ug/m3 cal</div>
                        <div className="text-[10px] text-[#4A635C]">{a.avg_pm25_raw} raw</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[#D6E3DC] bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-[#193B33] flex items-center gap-2">
                <Activity className="h-4 w-4 text-[#306D52]" />
                Recent Weighbridge Audits (v_batch_audit_summary)
              </h2>
              {batchRows.length === 0 ? (
                <p className="text-xs text-[#4A635C]">
                  No collector batches recorded yet. Sealed batches verified at <span className="font-mono">/hub</span> appear here.
                </p>
              ) : (
                <div className="space-y-2">
                  {batchRows.slice(0, 8).map((b, idx) => (
                    <div
                      key={`${b.batch_short_id}-${idx}`}
                      className="rounded-xl bg-[#F4F7F5] border border-[#D6E3DC] p-3 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-mono font-bold text-[#193B33]">
                          #{b.batch_short_id} &middot; {b.zone_code}
                        </div>
                        <div className="text-[11px] text-[#4A635C]">{b.material_stream}</div>
                      </div>
                      <div className="text-right font-mono">
                        <div className="font-bold">{b.status}</div>
                        <div className="text-[11px] text-[#4A635C]">
                          {b.verified_batch_kg !== null
                            ? `${Number(b.verified_batch_kg).toFixed(1)} kg (${b.discrepancy_pct ?? 0}% var)`
                            : `Est ${Number(b.est_total_weight_kg).toFixed(1)} kg`}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TRACK 2: EU / UK CBAM SECONDARY METALS PROVENANCE */}
      {activeTab === 'cbam' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#C5D5EC] bg-[#F2F6FC] p-4 text-xs text-[#0B1B36] space-y-1">
            <div className="font-bold flex items-center gap-1.5 text-[#003399]">
              <ShieldCheck className="h-4 w-4" />
              EU CBAM (Definitive Regime) &amp; UK CBAM (Jan 1, 2027) Pre-Audit Boundary
            </div>
            <p className="text-[#3A4D6B] leading-relaxed">
              This ledger tracks <strong>secondary iron, steel, and aluminium scrap only</strong> (<span className="font-mono">CBAM_SCRAP_METAL</span>) locked via two-stage weighbridge verification. Takeaway plastics and food packaging are strictly blocked at the PostgreSQL trigger layer. Output serves as structured pre-audit chain-of-custody evidence for accredited verifiers and authorized declarants.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl border border-[#C5D5EC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#003399]">{cbamRows.length}</div>
              <div className="text-xs text-[#475A78]">Verified Metal Batches</div>
            </div>
            <div className="rounded-2xl border border-[#C5D5EC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#0B1B36]">{totalCbamGrossKg.toFixed(1)} kg</div>
              <div className="text-xs text-[#475A78]">Gross Weighbridge Mass</div>
            </div>
            <div className="rounded-2xl border border-[#C5D5EC] bg-white p-4">
              <div className="font-mono text-2xl font-bold text-[#306D52]">{totalCbamNetKg.toFixed(1)} kg</div>
              <div className="text-xs text-[#475A78]">Net Verified Metal (Post-Impurity)</div>
            </div>
          </div>

          <section className="rounded-2xl border border-[#C5D5EC] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-[#0B1B36] flex items-center gap-2">
                <Scale className="h-4 w-4 text-[#003399]" />
                Verified Chain-of-Custody Ledger (v_cbam_scrap_provenance)
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={exportCbamCsv}
                  disabled={cbamRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#003399] hover:bg-[#002673] text-white px-3 py-1.5 text-xs font-bold disabled:opacity-50 transition"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CBAM Pre-Audit CSV
                </button>
                <button
                  type="button"
                  onClick={exportCbamJson}
                  disabled={cbamRows.length === 0}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#003399] text-[#003399] hover:bg-[#F2F6FC] px-3 py-1.5 text-xs font-bold disabled:opacity-50 transition"
                >
                  <FileJson className="h-3.5 w-3.5" />
                  Export DPP JSON
                </button>
              </div>
            </div>

            {loading ? (
              <p className="text-xs text-[#475A78]">Loading verified CBAM scrap metal manifests...</p>
            ) : cbamRows.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#C5D5EC] bg-[#F2F6FC] p-6 text-center space-y-1.5">
                <p className="text-sm font-bold text-[#0B1B36]">No verified CBAM scrap metal manifests yet</p>
                <p className="text-xs text-[#475A78] max-w-lg mx-auto">
                  All counters stay at 0 until a <span className="font-mono">CBAM_SCRAP_METAL</span> batch passes Stage-2 weighbridge verification on <span className="font-mono">/hub</span> and has its weighbridge ticket and CN code saved.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-[#C5D5EC] text-[#475A78]">
                      <th className="py-2 pr-3">Batch / Ticket</th>
                      <th className="py-2 pr-3">Metal &amp; Origin</th>
                      <th className="py-2 pr-3">CN Code</th>
                      <th className="py-2 pr-3">Receiving Facility</th>
                      <th className="py-2 pr-3 text-right">Gross kg</th>
                      <th className="py-2 pr-3 text-right">Impurity</th>
                      <th className="py-2 pr-3 text-right">Net Metal kg</th>
                      <th className="py-2">SHA-256 Digest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cbamRows.map((r) => (
                      <tr key={r.batch_uuid} className="border-b border-[#E6EEF9]">
                        <td className="py-2.5 pr-3">
                          <div className="font-mono font-bold text-[#0B1B36]">#{r.batch_uuid.slice(0, 8)}</div>
                          <div className="font-mono text-[11px] text-[#475A78]">{r.weighbridge_ticket_ref}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold">{r.metal_category.replace(/_/g, ' ')}</div>
                          <div className="text-[11px] text-[#475A78]">
                            {r.origin_zone_gh} &middot; {r.scrap_origin_type.replace(/_/g, ' ')}
                          </div>
                        </td>
                        <td className="py-2.5 pr-3 font-mono font-bold text-[#003399]">CN {r.downstream_cn_code}</td>
                        <td className="py-2.5 pr-3">
                          <div>{r.receiving_facility_name}</div>
                          <div className="text-[11px] font-mono text-[#475A78]">{r.receiving_facility_country}</div>
                        </td>
                        <td className="py-2.5 pr-3 text-right font-mono">{Number(r.gross_weighbridge_kg).toFixed(1)}</td>
                        <td className="py-2.5 pr-3 text-right font-mono">{Number(r.impurity_deduction_pct).toFixed(1)}%</td>
                        <td className="py-2.5 pr-3 text-right font-mono font-bold text-[#306D52]">
                          {Number(r.net_verified_metal_kg).toFixed(1)}
                        </td>
                        <td className="py-2.5 font-mono text-[10px] text-[#475A78]" title={r.record_sha256}>
                          {r.record_sha256.slice(0, 14)}...
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
