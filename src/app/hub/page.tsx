'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Scale,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Loader2,
  FileCheck2,
  Lock,
} from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabaseClient';
import PublicVerifyLinkBar from '@/components/PublicVerifyLinkBar';

interface IncomingBatch {
  batch_uuid: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
  hub_verified_at?: string | null;
}

interface CbamManifestRecord {
  batch_uuid: string;
  metal_category: 'aluminium_scrap' | 'ferrous_iron_steel_scrap';
  scrap_origin_type: 'post_consumer' | 'pre_consumer_industrial';
  downstream_cn_code: string;
  receiving_facility_name: string;
  receiving_facility_country: string;
  weighbridge_ticket_ref: string;
  scale_calibration_date: string | null;
  impurity_deduction_pct: number;
  net_verified_metal_kg: number | null;
  record_sha256: string | null;
}

const CN_CODES = [
  { code: '7601', label: '7601 - Unwrought Aluminium' },
  { code: '7604', label: '7604 - Aluminium Bars, Rods & Profiles' },
  { code: '7606', label: '7606 - Aluminium Plates, Sheets & Strip' },
  { code: '7206', label: '7206 - Iron & Non-Alloy Steel Ingots' },
  { code: '7207', label: '7207 - Semi-Finished Iron / Steel Products' },
  { code: '7214', label: '7214 - Iron / Steel Bars & Rods' },
  { code: '7308', label: '7308 - Iron / Steel Structures' },
];

export default function HubPage() {
  const [batches, setBatches] = useState<IncomingBatch[]>([]);
  const [manifestsByBatch, setManifestsByBatch] = useState<Record<string, CbamManifestRecord>>({});
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);

  // Stage-2 Weighbridge state
  const [batchUuid, setBatchUuid] = useState('');
  const [verifiedKg, setVerifiedKg] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [resultMsg, setResultMsg] = useState('');
  const [resultErr, setResultErr] = useState('');

  // CBAM Scrap Provenance Manifest state (CBAM_SCRAP_METAL only)
  const [metalCategory, setMetalCategory] = useState<'aluminium_scrap' | 'ferrous_iron_steel_scrap'>('aluminium_scrap');
  const [scrapOrigin, setScrapOrigin] = useState<'post_consumer' | 'pre_consumer_industrial'>('post_consumer');
  const [cnCode, setCnCode] = useState('7601');
  const [facilityName, setFacilityName] = useState('');
  const [facilityCountry, setFacilityCountry] = useState('GH');
  const [ticketRef, setTicketRef] = useState('');
  const [calDate, setCalDate] = useState('');
  const [impurityPct, setImpurityPct] = useState('2.0');
  const [savingCbam, setSavingCbam] = useState(false);
  const [cbamMsg, setCbamMsg] = useState('');
  const [cbamErr, setCbamErr] = useState('');

  const loadData = useCallback(async () => {
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data: userData } = await supabase.auth.getUser();
    setUserEmail(userData?.user?.email ?? null);
    setUserId(userData?.user?.id ?? null);

    const [batchRes, manifestRes] = await Promise.all([
      supabase
        .from('collector_batches')
        .select('batch_uuid, material_stream, zone_code, status, est_total_weight_kg, verified_batch_kg, discrepancy_pct, hub_verified_at')
        .order('created_at', { ascending: false })
        .limit(40),
      supabase
        .from('cbam_scrap_manifests')
        .select('batch_uuid, metal_category, scrap_origin_type, downstream_cn_code, receiving_facility_name, receiving_facility_country, weighbridge_ticket_ref, scale_calibration_date, impurity_deduction_pct, net_verified_metal_kg, record_sha256'),
    ]);

    if (batchRes.data) {
      setBatches(batchRes.data as IncomingBatch[]);
    }
    if (manifestRes.data) {
      const map: Record<string, CbamManifestRecord> = {};
      for (const row of manifestRes.data as CbamManifestRecord[]) {
        map[row.batch_uuid] = row;
      }
      setManifestsByBatch(map);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const selectedBatch = batches.find((b) => b.batch_uuid === batchUuid.trim()) || null;
  const existingManifest = selectedBatch ? manifestsByBatch[selectedBatch.batch_uuid] || null : null;

  function selectBatch(b: IncomingBatch) {
    setBatchUuid(b.batch_uuid);
    setVerifiedKg(b.verified_batch_kg !== null ? String(b.verified_batch_kg) : String(b.est_total_weight_kg));
    setResultMsg('');
    setResultErr('');
    setCbamMsg('');
    setCbamErr('');

    const existing = manifestsByBatch[b.batch_uuid];
    if (existing) {
      setMetalCategory(existing.metal_category);
      setScrapOrigin(existing.scrap_origin_type);
      setCnCode(existing.downstream_cn_code);
      setFacilityName(existing.receiving_facility_name);
      setFacilityCountry(existing.receiving_facility_country);
      setTicketRef(existing.weighbridge_ticket_ref);
      setCalDate(existing.scale_calibration_date ?? '');
      setImpurityPct(String(existing.impurity_deduction_pct ?? 0));
    } else {
      setFacilityName('');
      setTicketRef('');
      setCalDate('');
      setImpurityPct('2.0');
    }
  }

  async function handleVerifyBatch(e: React.FormEvent) {
    e.preventDefault();
    setResultMsg('');
    setResultErr('');

    const supabase = getBrowserSupabase();
    if (!supabase) {
      setResultErr('Connection unavailable. Please refresh and try again.');
      return;
    }

    const trimmed = batchUuid.trim();
    const kg = Number(verifiedKg);
    if (!trimmed || Number.isNaN(kg) || kg <= 0) {
      setResultErr('Enter a valid Batch UUID and positive weighbridge weight (kg).');
      return;
    }

    setVerifying(true);
    const { data, error } = await supabase.rpc('verify_collector_batch', {
      p_batch_uuid: trimmed,
      p_verified_batch_kg: kg,
    });
    setVerifying(false);

    if (error) {
      setResultErr("Could not verify batch. Check your Hub Operator sign-in and batch ID.");
      return;
    }

    const status = String(data ?? 'UPDATED');
    setResultMsg(
      status === 'VERIFIED'
        ? `Batch ${trimmed.slice(0, 8)} locked as VERIFIED (${kg.toFixed(2)} kg).`
        : `Batch ${trimmed.slice(0, 8)} flagged as ${status} (>15% variance from collector estimate).`
    );
    await loadData();
  }

  async function handleSaveCbamManifest(e: React.FormEvent) {
    e.preventDefault();
    setCbamMsg('');
    setCbamErr('');

    const supabase = getBrowserSupabase();
    if (!supabase) {
      setCbamErr('Connection unavailable. Please refresh and try again.');
      return;
    }
    if (!selectedBatch) {
      setCbamErr('Select a verified scrap metal batch first.');
      return;
    }
    if (selectedBatch.material_stream !== 'CBAM_SCRAP_METAL') {
      setCbamErr('CBAM manifests are strictly blocked for non-metal streams.');
      return;
    }
    if (selectedBatch.status !== 'VERIFIED') {
      setCbamErr('Lock Stage-2 weighbridge verification (VERIFIED) before issuing a CBAM manifest.');
      return;
    }
    if (!facilityName.trim() || !ticketRef.trim()) {
      setCbamErr('Receiving facility name and weighbridge ticket reference are required.');
      return;
    }

    const impurity = Number(impurityPct);
    if (Number.isNaN(impurity) || impurity < 0 || impurity > 50) {
      setCbamErr('Impurity deduction must be between 0% and 50%.');
      return;
    }

    setSavingCbam(true);
    const { data, error } = await supabase
      .from('cbam_scrap_manifests')
      .upsert(
        {
          batch_uuid: selectedBatch.batch_uuid,
          metal_category: metalCategory,
          scrap_origin_type: scrapOrigin,
          downstream_cn_code: cnCode,
          receiving_facility_name: facilityName.trim(),
          receiving_facility_country: (facilityCountry.trim().toUpperCase() || 'GH').slice(0, 2),
          weighbridge_ticket_ref: ticketRef.trim(),
          scale_calibration_date: calDate ? calDate : null,
          impurity_deduction_pct: impurity,
          created_by: userId,
        },
        { onConflict: 'batch_uuid' }
      )
      .select('net_verified_metal_kg, record_sha256')
      .single();

    setSavingCbam(false);

    if (error) {
      setCbamErr(`Could not save CBAM manifest: ${error.message}`);
      return;
    }

    const netKg = data?.net_verified_metal_kg ?? 0;
    const hash = data?.record_sha256 ? String(data.record_sha256).slice(0, 16) : '';
    setCbamMsg(
      `CBAM Pre-Audit Manifest locked! Net Verified Metal: ${Number(netKg).toFixed(2)} kg | SHA-256: ${hash}...`
    );
    await loadData();
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-[#111317] text-white p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706] px-2.5 py-0.5 text-[11px] font-semibold text-[#F59E0B]">
            <Scale className="h-3.5 w-3.5" />
            Stage-2 Hub Weighbridge Lock (&plusmn;15% Tolerance)
          </div>
          <h1 className="text-xl font-bold tracking-tight">Hub Verification &amp; CBAM Metal Provenance</h1>
          <p className="text-xs text-white/80 max-w-2xl">
            Confirm bulk scale weights to unlock collector batches. Verified secondary scrap metal batches can attach chain-of-custody details (ticket reference, CN code, impurity deduction, and tamper-evident seal).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/20 px-3 py-2 text-xs font-semibold transition"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {!userEmail && (
            <Link
              href="/login"
              className="rounded-xl bg-[#F59E0B] text-[#111317] px-3.5 py-2 text-xs font-bold"
            >
              Hub Operator Sign In
            </Link>
          )}
        </div>
      </section>

      {!userEmail && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            You are viewing in read-only mode. Sign in with a <strong>Hub Operator</strong> account on{' '}
            <Link href="/login" className="underline font-bold">/login</Link> to lock weighbridge weights and save CBAM manifests.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Weighbridge Lock + CBAM Metadata Panel */}
        <div className="lg:col-span-7 space-y-5">
          <form
            onSubmit={handleVerifyBatch}
            className="rounded-2xl border border-[#D6E3DC] bg-white p-5 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#111317] flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#D97706]" />
                1. Lock Weighbridge Mass Balance
              </h2>
              {selectedBatch && (
                <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[#EEF6F2] text-[#111317]">
                  {selectedBatch.material_stream}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <label className="sm:col-span-2 block text-xs font-semibold text-[#181B22]">
                Batch UUID (click a row on right or paste)
                <input id="eco-page-xxxxxxxx-xxxx-4xxx-yxxx-xxxx" name="eco-page-xxxxxxxx-xxxx-4xxx-yxxx-xxxx"
                  value={batchUuid}
                  onChange={(e) => setBatchUuid(e.target.value)}
                  placeholder="xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx"
                  className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 font-mono text-xs"
                />
              </label>

              <label className="block text-xs font-semibold text-[#181B22]">
                Weighbridge Gross (kg)
                <input id="eco-page-10-50" name="eco-page-10-50"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={verifiedKg}
                  onChange={(e) => setVerifiedKg(e.target.value)}
                  placeholder="10.50"
                  className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 font-mono text-xs"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={verifying}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#D97706] hover:bg-[#245540] text-white py-2.5 text-xs font-bold disabled:opacity-60 transition"
            >
              {verifying ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scale className="h-4 w-4" />}
              {verifying ? 'Verifying weight...' : 'Lock Weighbridge Verification'}
            </button>

            {resultMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{resultMsg}</span>
              </div>
            )}

            {resultErr && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-900">
                {resultErr}
              </div>
            )}
          </form>

          {/* 2. CBAM Pre-Audit Provenance Form (Strict Metal-Only Guardrail) */}
          {selectedBatch && selectedBatch.material_stream !== 'CBAM_SCRAP_METAL' && (
            <div className="rounded-2xl border border-[#D6E3DC] bg-[#EEF6F2] p-4 text-xs text-[#111317] space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Lock className="h-4 w-4 text-[#D97706]" />
                Domestic Recycling Stream
              </div>
              <p className="text-[#4A635C]">
                Plastics, food packaging, e-waste, and organics are tracked strictly for local recycling and Ghana EPA reporting - never mixed into CBAM metal records.
              </p>
            </div>
          )}

          {selectedBatch && selectedBatch.material_stream === 'CBAM_SCRAP_METAL' && (
            <form
              onSubmit={handleSaveCbamManifest}
              className="rounded-2xl border-2 border-[#1B365D]/25 bg-white p-5 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#1B365D] flex items-center gap-2">
                    <FileCheck2 className="h-4 w-4 text-[#1B365D]" />
                    2. EU / UK CBAM Secondary Metal Pre-Audit Manifest
                  </h2>
                  <p className="text-[11px] text-[#4A635C] mt-0.5">
                    Structured chain-of-custody evidence for accredited verifiers (iron/steel &amp; aluminium scrap only).
                  </p>
                </div>
                <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#EBF1FA] text-[#1B365D] font-bold">
                  {selectedBatch.status === 'VERIFIED' ? 'READY FOR MANIFEST' : `LOCK WEIGHT FIRST (${selectedBatch.status})`}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold">
                  Scrap Metal Category
                  <select id="eco-page-select" name="eco-page-select"
                    value={metalCategory}
                    onChange={(e) => {
                      const val = e.target.value as 'aluminium_scrap' | 'ferrous_iron_steel_scrap';
                      setMetalCategory(val);
                      setCnCode(val === 'aluminium_scrap' ? '7601' : '7207');
                    }}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs"
                  >
                    <option value="aluminium_scrap">Aluminium Scrap (Secondary Smelt)</option>
                    <option value="ferrous_iron_steel_scrap">Ferrous Iron / Steel Scrap</option>
                  </select>
                </label>

                <label className="block text-xs font-semibold">
                  Scrap Origin Type
                  <select id="eco-page-select-1" name="eco-page-select-1"
                    value={scrapOrigin}
                    onChange={(e) => setScrapOrigin(e.target.value as 'post_consumer' | 'pre_consumer_industrial')}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs"
                  >
                    <option value="post_consumer">Post-Consumer Scrap</option>
                    <option value="pre_consumer_industrial">Pre-Consumer / Industrial Scrap</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold">
                  Downstream CBAM CN Code
                  <select id="eco-page-select-2" name="eco-page-select-2"
                    value={cnCode}
                    onChange={(e) => setCnCode(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-mono"
                  >
                    {CN_CODES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-semibold">
                  Weighbridge Ticket Reference
                  <input id="eco-page-e-g-wb-acc-2026-0041" name="eco-page-e-g-wb-acc-2026-0041"
                    value={ticketRef}
                    onChange={(e) => setTicketRef(e.target.value)}
                    placeholder="e.g. WB-ACC-2026-0041"
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="sm:col-span-2 block text-xs font-semibold">
                  Receiving Smelter / Hub Facility Name
                  <input id="eco-page-e-g-tema-secondary-aluminium" name="eco-page-e-g-tema-secondary-aluminium"
                    value={facilityName}
                    onChange={(e) => setFacilityName(e.target.value)}
                    placeholder="e.g. Tema Secondary Aluminium Yard"
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs"
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Country (ISO-2)
                  <input id="eco-page-input" name="eco-page-input"
                    maxLength={2}
                    value={facilityCountry}
                    onChange={(e) => setFacilityCountry(e.target.value.toUpperCase())}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-mono uppercase"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block text-xs font-semibold">
                  Impurity / Moisture Deduction (%)
                  <input id="eco-page-input-3" name="eco-page-input-3"
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    value={impurityPct}
                    onChange={(e) => setImpurityPct(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-mono"
                  />
                </label>

                <label className="block text-xs font-semibold">
                  Scale Calibration Date (Optional)
                  <input id="eco-page-input-4" name="eco-page-input-4"
                    type="date"
                    value={calDate}
                    onChange={(e) => setCalDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-[#D6E3DC] bg-[#F7F6F2] px-3 py-2 text-xs font-mono"
                  />
                </label>
              </div>

              {existingManifest?.record_sha256 && (
                <div className="rounded-xl bg-[#EBF1FA] border border-[#C5D5EC] p-3 text-[11px] font-mono text-[#1B365D] space-y-1 break-all">
                  <div>
                    <strong>Net Verified Metal:</strong> {Number(existingManifest.net_verified_metal_kg ?? 0).toFixed(2)} kg
                  </div>
                  <div>
                    <strong>SHA-256 Digest:</strong> {existingManifest.record_sha256}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={savingCbam || selectedBatch.status !== 'VERIFIED'}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#1B365D] hover:bg-[#132846] text-white py-2.5 text-xs font-bold disabled:opacity-50 transition"
              >
                {savingCbam ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />}
                {savingCbam ? 'Computing SHA-256 & Saving...' : 'Save CBAM Pre-Audit Manifest'}
              </button>

              {cbamMsg && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900">
                  {cbamMsg}
                </div>
              )}

              {cbamErr && (
                <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs font-semibold text-red-900">
                  {cbamErr}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Right: Incoming & Verified Batches Queue */}
        <div className="lg:col-span-5 space-y-3">
            {selectedBatch && selectedBatch.status === 'VERIFIED' && (
              <PublicVerifyLinkBar
                batchUuid={selectedBatch.batch_uuid}
                materialStream={selectedBatch.material_stream}
              />
            )}
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wide text-[#4A635C]">
              Collector Batches ({batches.length})
            </h2>
            <Link href="/dashboard" className="text-xs font-bold text-[#D97706] hover:underline">
              View Impact &amp; CBAM Ledger &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="rounded-2xl border border-[#D6E3DC] bg-white p-5 text-xs text-[#4A635C]">
              Loading collector batches...
            </div>
          ) : batches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D6E3DC] bg-white p-6 text-center space-y-2">
              <p className="text-sm font-bold text-[#111317]">No batches queued yet</p>
              <p className="text-xs text-[#4A635C]">
                Sealed manifests from <Link href="/collector" className="underline font-semibold">/collector</Link> appear here for weighbridge verification.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {batches.map((b) => {
                const isSelected = b.batch_uuid === batchUuid.trim();
                const hasCbam = Boolean(manifestsByBatch[b.batch_uuid]);
                const isMetal = b.material_stream === 'CBAM_SCRAP_METAL';
                return (
                  <button
                    key={b.batch_uuid}
                    type="button"
                    onClick={() => selectBatch(b)}
                    className={`w-full text-left rounded-2xl border p-3.5 transition space-y-1.5 ${
                      isSelected
                        ? 'border-[#D97706] bg-[#EEF6F2] ring-1 ring-[#D97706]'
                        : 'border-[#D6E3DC] bg-white hover:border-[#D97706]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#111317]">
                        #{b.batch_uuid.slice(0, 8)}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {isMetal && (
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#EBF1FA] text-[#1B365D]">
                            {hasCbam ? 'CBAM SEALED' : 'CBAM METAL'}
                          </span>
                        )}
                        <span
                          className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded ${
                            b.status === 'VERIFIED'
                              ? 'bg-emerald-100 text-emerald-900'
                              : b.status === 'DISCREPANCY_REVIEW'
                              ? 'bg-red-100 text-red-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-[#4A635C] flex items-center justify-between">
                      <span>{b.zone_code} &middot; {b.material_stream.replace(/_/g, ' ')}</span>
                      <span className="font-mono font-semibold text-[#181B22]">
                        Est {Number(b.est_total_weight_kg).toFixed(1)} kg
                        {b.verified_batch_kg !== null ? ` / Ver ${Number(b.verified_batch_kg).toFixed(1)} kg` : ''}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
