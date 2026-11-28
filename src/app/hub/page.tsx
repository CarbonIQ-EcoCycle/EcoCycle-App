'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Scale,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabaseClient';

interface IncomingBatch {
  batch_uuid: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
}

export default function HubPage() {
  const [batchUuid, setBatchUuid] = useState('');
  const [verifiedKg, setVerifiedKg] = useState('');
  const [batches, setBatches] = useState<IncomingBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [resultStatus, setResultStatus] = useState<'VERIFIED' | 'DISCREPANCY_REVIEW' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadIncoming = useCallback(async () => {
    setLoading(true);
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    const { data, error } = await supabase
      .from('collector_batches')
      .select(
        'batch_uuid, material_stream, zone_code, status, est_total_weight_kg, verified_batch_kg, discrepancy_pct'
      )
      .order('created_at', { ascending: false })
      .limit(15);

    if (!error && data) {
      setBatches(data as IncomingBatch[]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadIncoming();
  }, [loadIncoming]);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setResultStatus(null);

    const supabase = getBrowserSupabase();
    if (!supabase) {
      setErrorMsg('Supabase environment variables are not configured.');
      return;
    }

    const kgNum = Number(verifiedKg);
    if (!batchUuid.trim() || !Number.isFinite(kgNum) || kgNum <= 0) {
      setErrorMsg('Enter a valid Batch UUID and positive scale weight (kg).');
      return;
    }

    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc('verify_collector_batch', {
        p_batch_uuid: batchUuid.trim(),
        p_verified_batch_kg: kgNum,
        p_tolerance_pct: 15.0,
      });

      if (error) {
        throw new Error(error.message || 'Weighbridge verification failed.');
      }

      const status = String(data) as 'VERIFIED' | 'DISCREPANCY_REVIEW';
      setResultStatus(status);
      setVerifiedKg('');
      await loadIncoming();
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Make sure you are signed in with a HUB_WEIGHBRIDGE account on /login.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl bg-[#193B33] p-5 text-white shadow-md sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#AEEDCB]">
              03 • Stage-2 Anti-Fraud Scale Lock
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Hub Weighbridge Verification
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
              Enter the independent scale reading for a sealed roaming manifest. Batches within ±15% unlock verified child pickups pro-rata; larger gaps flag Discrepancy Review.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadIncoming()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </section>

      {/* Weighbridge Lock Form */}
      <section className="rounded-2xl border border-[#D3DBD6] bg-white p-5 shadow-sm">
        <form onSubmit={(e) => void handleVerify(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="hub-batch-uuid"
              className="text-xs font-bold uppercase tracking-wider text-[#5C6B65]"
            >
              Manifest Batch UUID
            </label>
            <input
              id="hub-batch-uuid"
              type="text"
              required
              placeholder="Paste Batch UUID or tap an incoming batch below"
              value={batchUuid}
              onChange={(e) => setBatchUuid(e.target.value)}
              className="w-full rounded-xl border border-[#D3DBD6] bg-white px-3.5 py-2.5 font-mono text-xs font-semibold text-[#193B33] focus:border-[#306D52] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="hub-weight-kg"
              className="text-xs font-bold uppercase tracking-wider text-[#5C6B65]"
            >
              Verified Hub Scale Weight (kg)
            </label>
            <input
              id="hub-weight-kg"
              type="number"
              step="0.01"
              min="0.1"
              required
              placeholder="e.g., 10.5"
              value={verifiedKg}
              onChange={(e) => setVerifiedKg(e.target.value)}
              className="w-full rounded-xl border border-[#D3DBD6] bg-white px-3.5 py-2.5 text-sm font-bold text-[#193B33] focus:border-[#306D52] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#306D52] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#193B33] disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running ±15% Mass-Balance RPC...
              </>
            ) : (
              <>
                <Scale className="h-4 w-4" />
                Lock Weighbridge Verification
              </>
            )}
          </button>
        </form>

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {resultStatus === 'VERIFIED' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#306D52]/40 bg-[#AEEDCB]/35 p-3.5 text-xs font-bold text-[#193B33]">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#306D52]" />
            <div>
              <p>VERIFIED — Mass Balance Passed (±15%)</p>
              <p className="mt-0.5 font-medium text-[#306D52]">
                Child pickup events are now locked and allocated verified kg pro-rata.
              </p>
            </div>
          </div>
        )}

        {resultStatus === 'DISCREPANCY_REVIEW' && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs font-bold text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p>DISCREPANCY_REVIEW — Exceeds ±15% Tolerance</p>
              <p className="mt-0.5 font-medium text-amber-800">
                Child pickups remain locked pending supervisor audit.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Incoming Batches Picker */}
      <section className="space-y-3">
        <h2 className="px-1 text-sm font-bold uppercase tracking-wider text-[#306D52]">
          Incoming &amp; Recent Hub Batches ({batches.length})
        </h2>

        {batches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D3DBD6] bg-white p-6 text-center text-xs text-[#5C6B65]">
            Sign in with a HUB_WEIGHBRIDGE role on /login to view incoming collector manifests.
          </div>
        ) : (
          <div className="space-y-2.5">
            {batches.map((b) => (
              <button
                key={b.batch_uuid}
                type="button"
                onClick={() => setBatchUuid(b.batch_uuid)}
                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#D3DBD6] bg-white p-4 text-left shadow-xs transition hover:border-[#306D52]"
              >
                <div>
                  <p className="font-mono text-xs font-bold text-[#193B33]">
                    {b.batch_uuid}
                  </p>
                  <p className="mt-0.5 text-xs text-[#5C6B65]">
                    {b.material_stream === 'CBAM_SCRAP_METAL' ? 'CBAM Metal' : 'Plastics'} •{' '}
                    {b.zone_code} • Est. <strong>{b.est_total_weight_kg} kg</strong>
                    {b.verified_batch_kg !== null && (
                      <>
                        {' '}• Verified <strong>{b.verified_batch_kg} kg</strong> (
                        {b.discrepancy_pct ?? 0}% diff)
                      </>
                    )}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
                    b.status === 'VERIFIED'
                      ? 'bg-[#AEEDCB] text-[#193B33]'
                      : b.status === 'DISCREPANCY_REVIEW'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {b.status === 'VERIFIED' && <CheckCircle2 className="h-3 w-3" />}
                  {b.status.replaceAll('_', ' ')}
                </span>
              </button>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
