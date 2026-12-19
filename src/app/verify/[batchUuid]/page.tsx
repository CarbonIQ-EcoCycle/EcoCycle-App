'use client';

import React, { Suspense, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck, Download, ArrowLeft, AlertCircle } from 'lucide-react';
import { getEcoCyclePublicSupabase } from '@/lib/graStampHash';

interface PublicBatchRecord {
  batch_uuid: string;
  material_stream: string;
  regulatory_track: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number;
  discrepancy_pct: number;
  hub_verified_at: string | null;
  created_at: string;
  batch_digest_sha256: string;
}

function VerifyBatchContent() {
  const params = useParams();
  const batchUuid = typeof params?.batchUuid === 'string' ? params.batchUuid : '';

  const [record, setRecord] = useState<PublicBatchRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    async function loadBatch() {
      if (!batchUuid) {
        setErrorMsg('No batch UUID specified.');
        setLoading(false);
        return;
      }
      const supabase = getEcoCyclePublicSupabase();
      if (!supabase) {
        setErrorMsg('Public verification ledger is not configured in environment variables.');
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('v_public_batch_verify')
        .select('*')
        .eq('batch_uuid', batchUuid)
        .maybeSingle();

      if (error) {
        setErrorMsg(error.message);
      } else if (!data) {
        setErrorMsg('No Stage-2 weighbridge-verified batch found for this UUID.');
      } else {
        setRecord(data as PublicBatchRecord);
      }
      setLoading(false);
    }

    loadBatch();
  }, [batchUuid]);

  function downloadDppJson() {
    if (!record) return;
    const isCbam = record.regulatory_track === 'TRACK_2_CBAM_PRE_AUDIT_METAL';
    const dppPayload = {
      schema: 'ecocycle-public-preaudit-dpp-v1',
      notice: isCbam
        ? 'Pre-audit first-mile chain-of-custody evidence for secondary scrap metals. Does not replace an accredited EU/UK CBAM verifier.'
        : 'Domestic circular recovery record (Track 1). Strictly excluded from EU/UK CBAM metal manifests.',
      pii_included: false,
      batch: record,
      exported_at_utc: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(dppPayload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ecocycle-verify-${record.batch_uuid.slice(0, 8)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-4 rounded-2xl border border-[#193B33]/15 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#306D52]">
        <ShieldCheck className="h-4 w-4" />
        <span>EcoCycle Public Zero-PII Verification Ledger</span>
      </div>

      <h1 className="mt-2 text-xl font-bold">Batch Chain-of-Custody Record</h1>
      <p className="mt-1 font-mono text-xs text-[#193B33]/65">{batchUuid || 'â€”'}</p>

      {loading && (
        <p className="mt-6 text-sm text-[#193B33]/70">Verifying Stage-2 weighbridge record...</p>
      )}

      {!loading && errorMsg && (
        <div className="mt-6 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!loading && record && (
        <div className="mt-6 space-y-4">
          <div className="inline-flex rounded-full bg-[#193B33] px-3 py-1 text-xs font-semibold text-white">
            {record.regulatory_track === 'TRACK_2_CBAM_PRE_AUDIT_METAL'
              ? 'Track 2: EU/UK CBAM Secondary Scrap Metal (Pre-Audit)'
              : 'Track 1: Domestic Circular / Voluntary rPET (Non-CBAM)'}
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Status</div>
              <div className="mt-1 font-bold text-[#306D52]">{record.status}</div>
            </div>
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Zone</div>
              <div className="mt-1 font-bold">{record.zone_code}</div>
            </div>
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Verified Mass</div>
              <div className="mt-1 font-bold">{record.verified_batch_kg} kg</div>
            </div>
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Est. Manifest Mass</div>
              <div className="mt-1 font-bold">{record.est_total_weight_kg} kg</div>
            </div>
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Mass Variance</div>
              <div className="mt-1 font-bold">{record.discrepancy_pct}% (&le; 15%)</div>
            </div>
            <div className="rounded-xl bg-[#F7FAF8] p-3">
              <div className="text-[#193B33]/60">Locked (UTC)</div>
              <div className="mt-1 font-bold">
                {record.hub_verified_at
                  ? new Date(record.hub_verified_at).toISOString().slice(0, 16).replace('T', ' ')
                  : 'â€”'}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#193B33]/15 bg-[#F7FAF8] p-3">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[#193B33]/65">
              Tamper-Evident SHA-256 Batch Digest
            </div>
            <p className="mt-1 break-all font-mono text-xs">{record.batch_digest_sha256}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={downloadDppJson}
              className="inline-flex items-center gap-2 rounded-xl bg-[#193B33] px-4 py-2 text-xs font-semibold text-white hover:bg-[#306D52]"
            >
              <Download className="h-4 w-4" />
              Export Pre-Audit DPP JSON
            </button>
            <span className="text-[11px] text-[#193B33]/60">
              Zero personal PII exposed (Ghana Act 843 compliant).
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VerifyBatchPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-8 text-[#193B33]">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#306D52] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to EcoCycle Dashboard
      </Link>

      <Suspense
        fallback={
          <div className="mt-4 rounded-2xl border border-[#193B33]/15 bg-white p-6 text-sm text-[#193B33]/70 shadow-sm">
            Loading public batch verification ledger...
          </div>
        }
      >
        <VerifyBatchContent />
      </Suspense>
    </main>
  );
}