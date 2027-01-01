'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Truck,
  PlusCircle,
  CheckCircle2,
  Copy,
  Check,
  Lock,
  RefreshCw,
  AlertTriangle,
  PackageCheck,
} from 'lucide-react';
import { getBrowserSupabase } from '@/lib/supabaseClient';

type StreamType = 'DOMESTIC_PLASTIC_PACKAGING' | 'CBAM_SCRAP_METAL';

interface OpenEventRow {
  event_uuid: string;
  material_class: string;
  material_stream: string;
  zone_code: string;
  est_weight_kg: number;
  batch_uuid: string | null;
  i_gate_confirmed: boolean;
  created_at: string;
}

interface BatchRow {
  batch_uuid: string;
  material_stream: string;
  zone_code: string;
  status: string;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  created_at: string;
}

const ZONES = ['UG_LEGON', 'MADINA', 'EAST_LEGON', 'OSU', 'ACCRA_CENTRAL'];

function newUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function statusPill(status: string): string {
  if (status === 'VERIFIED') return 'bg-[#F59E0B] text-[#111317]';
  if (status === 'DISCREPANCY_REVIEW') return 'bg-rose-100 text-rose-800';
  if (status === 'IN_TRANSIT') return 'bg-amber-100 text-amber-900';
  return 'bg-[#F7F6F2] text-[#D97706] ring-1 ring-[#D6D3CD]';
}

export default function CollectorPage() {
  const [stream, setStream] = useState<StreamType>('DOMESTIC_PLASTIC_PACKAGING');
  const [zoneCode, setZoneCode] = useState('UG_LEGON');

  const [batches, setBatches] = useState<BatchRow[]>([]);
  const [activeBatchId, setActiveBatchId] = useState<string | null>(null);
  const [openEvents, setOpenEvents] = useState<OpenEventRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const supabase = getBrowserSupabase();
    if (!supabase) {
      setLoading(false);
      return;
    }

    try {
      const [{ data: batchData, error: bErr }, { data: eventData, error: eErr }] =
        await Promise.all([
          supabase
            .from('collector_batches')
            .select(
              'batch_uuid, material_stream, zone_code, status, est_total_weight_kg, verified_batch_kg, created_at'
            )
            .order('created_at', { ascending: false })
            .limit(15),
          supabase
            .from('waste_events')
            .select(
              'event_uuid, material_class, material_stream, zone_code, est_weight_kg, batch_uuid, i_gate_confirmed, created_at'
            )
            .eq('dispatchable', true)
            .eq('i_hub_verified', false)
            .order('created_at', { ascending: false })
            .limit(30),
        ]);

      if (bErr) setErrorMsg(bErr.message);
      if (eErr) setErrorMsg(eErr.message);

      const nextBatches = (batchData ?? []) as BatchRow[];
      setBatches(nextBatches);
      setOpenEvents((eventData ?? []) as OpenEventRow[]);

      if (!activeBatchId) {
        const firstOpen = nextBatches.find((b) => b.status === 'OPEN');
        if (firstOpen) setActiveBatchId(firstOpen.batch_uuid);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load collector data.');
    } finally {
      setLoading(false);
    }
  }, [activeBatchId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleStartBatch() {
    setErrorMsg(null);
    setBanner(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    const { data: authData } = await supabase.auth.getUser();
    if (!authData.user) {
      setErrorMsg('Sign in on /login with a Roaming Collector account to create a manifest.');
      return;
    }

    const batchUuid = newUuid();
    const { error } = await supabase.from('collector_batches').insert({
      batch_uuid: batchUuid,
      collector_id: authData.user.id,
      material_stream: stream,
      zone_code: zoneCode,
      status: 'OPEN',
      est_total_weight_kg: 0,
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setActiveBatchId(batchUuid);
    setBanner(`Started new ${stream === 'CBAM_SCRAP_METAL' ? 'CBAM Scrap Metal' : 'Domestic Plastic'} manifest.`);
    await loadData();
  }

  async function handleConfirmGate(ev: OpenEventRow) {
    setErrorMsg(null);
    setBanner(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    const activeBatch = batches.find((b) => b.batch_uuid === activeBatchId);
    if (!activeBatch || activeBatch.status !== 'OPEN') {
      setErrorMsg('Select or start an OPEN roaming batch first.');
      return;
    }
    if (activeBatch.material_stream !== ev.material_stream) {
      setErrorMsg(
        `Stream separation enforced: cannot attach a ${ev.material_stream} pickup to a ${activeBatch.material_stream} batch.`
      );
      return;
    }

    const { error } = await supabase
      .from('waste_events')
      .update({ batch_uuid: activeBatch.batch_uuid, i_gate_confirmed: true })
      .eq('event_uuid', ev.event_uuid);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    const newTotal = Number(activeBatch.est_total_weight_kg || 0) + Number(ev.est_weight_kg || 0);
    await supabase
      .from('collector_batches')
      .update({ est_total_weight_kg: Number(newTotal.toFixed(2)) })
      .eq('batch_uuid', activeBatch.batch_uuid);

    setBanner(`Gate-confirmed ${ev.material_class.replaceAll('_', ' ')} (${ev.est_weight_kg} kg) into active manifest.`);
    await loadData();
  }

  async function handleSealBatch(batchUuid: string) {
    setErrorMsg(null);
    setBanner(null);
    const supabase = getBrowserSupabase();
    if (!supabase) return;

    const { error } = await supabase
      .from('collector_batches')
      .update({ status: 'IN_TRANSIT' })
      .eq('batch_uuid', batchUuid);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setBanner('Manifest sealed as IN_TRANSIT — ready for Stage-2 Hub Weighbridge lock.');
    await loadData();
  }

  function copyBatchUuid(id: string) {
    void navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  const activeBatch = batches.find((b) => b.batch_uuid === activeBatchId) ?? null;

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl bg-[#111317] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
              02 • Stage-1 Gate Confirmation
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Roaming Collector Manifest
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
              Batch gate-confirmed pickups by weight while enforcing strict separation between domestic plastics and EU CBAM scrap metals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-white/20"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </section>

      {errorMsg && (
        <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-semibold text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {banner && (
        <div className="flex items-start gap-2 rounded-2xl border border-[#D97706]/30 bg-[#F59E0B]/30 p-3.5 text-xs font-semibold text-[#111317]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <span>{banner}</span>
        </div>
      )}

      {/* Create Batch Card */}
      <section className="rounded-2xl border border-[#D6D3CD] bg-white p-4 shadow-sm sm:p-5">
        <h2 className="text-sm font-bold text-[#111317]">Start New Roaming Batch</h2>
        <p className="mt-0.5 text-xs text-[#57534E]">
          Each manifest locks to one stream—plastics and CBAM scrap metals can never mix.
        </p>

        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <select id="eco-page-select" name="eco-page-select" aria-label={"Select option"}
            value={stream}
            onChange={(e) => setStream(e.target.value as StreamType)}
            className="rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-xs font-bold text-[#111317] focus:border-[#D97706] focus:outline-none"
          >
            <option value="DOMESTIC_PLASTIC_PACKAGING">Domestic Plastic Packaging</option>
            <option value="CBAM_SCRAP_METAL">EU CBAM Scrap Metal</option>
          </select>

          <select id="eco-page-select-1" name="eco-page-select-1" aria-label={"Select option"}
            value={zoneCode}
            onChange={(e) => setZoneCode(e.target.value)}
            className="rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-xs font-bold text-[#111317] focus:border-[#D97706] focus:outline-none"
          >
            {ZONES.map((z) => (
              <option key={z} value={z}>
                {z.replaceAll('_', ' ')}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void handleStartBatch()}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D97706] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#27272A]"
          >
            <PlusCircle className="h-4 w-4" />
            Start New Batch
          </button>
        </div>
      </section>

      {/* Active & Recent Batches */}
      <section className="space-y-3">
        <h2 className="px-1 text-sm font-bold uppercase tracking-wider text-[#D97706]">
          Your Manifests ({batches.length})
        </h2>

        {batches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6D3CD] bg-white p-6 text-center text-xs text-[#57534E]">
            No roaming batches yet. Sign in as a Collector and start a new batch above.
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {batches.map((b) => {
              const selected = b.batch_uuid === activeBatchId;
              return (
                <div
                  key={b.batch_uuid}
                  onClick={() => setActiveBatchId(b.batch_uuid)}
                  className={`cursor-pointer rounded-2xl border p-4 shadow-sm transition ${
                    selected
                      ? 'border-[#D97706] bg-[#F59E0B]/15 ring-1 ring-[#D97706]'
                      : 'border-[#D6D3CD] bg-white hover:border-[#D97706]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusPill(b.status)}`}
                      >
                        {b.status.replaceAll('_', ' ')}
                      </span>
                      <p className="mt-1.5 text-sm font-extrabold text-[#111317]">
                        {b.material_stream === 'CBAM_SCRAP_METAL'
                          ? 'EU CBAM Scrap Metal'
                          : 'Domestic Plastics'}
                      </p>
                      <p className="text-[11px] text-[#57534E]">
                        {b.zone_code.replaceAll('_', ' ')} • Est.{' '}
                        <strong className="text-[#111317]">{b.est_total_weight_kg} kg</strong>
                        {b.verified_batch_kg !== null && (
                          <> • Hub: <strong>{b.verified_batch_kg} kg</strong></>
                        )}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyBatchUuid(b.batch_uuid);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#D6D3CD] bg-white px-2 py-1 text-[10px] font-bold text-[#111317] hover:bg-[#F7F6F2]"
                      title="Copy Batch UUID for Hub Weighbridge"
                    >
                      {copiedId === b.batch_uuid ? (
                        <>
                          <Check className="h-3 w-3 text-[#D97706]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          UUID
                        </>
                      )}
                    </button>
                  </div>

                  {b.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void handleSealBatch(b.batch_uuid);
                      }}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#111317] px-3 py-2 text-xs font-bold text-[#F59E0B] transition hover:bg-[#D97706] hover:text-white"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      Seal Manifest for Hub Weighbridge
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Open Dispatchable Pickups */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#D97706]">
            Open Household &amp; Scrap Pickups ({openEvents.length})
          </h2>
          {activeBatch && (
            <span className="text-[11px] font-semibold text-[#57534E]">
              Active: {activeBatch.batch_uuid.slice(0, 8)}
            </span>
          )}
        </div>

        {openEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6D3CD] bg-white p-6 text-center text-xs text-[#57534E]">
            No open dispatchable pickups right now. Scan a recyclable plastic or scrap metal item on /scan first.
          </div>
        ) : (
          <div className="space-y-2.5">
            {openEvents.map((ev) => (
              <div
                key={ev.event_uuid}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D6D3CD] bg-white p-4 shadow-xs"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F7F6F2] text-[#D97706]">
                    {ev.i_gate_confirmed ? (
                      <PackageCheck className="h-5 w-5" />
                    ) : (
                      <Truck className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#111317]">
                      {ev.material_class.replaceAll('_', ' ')}
                    </p>
                    <p className="text-xs text-[#57534E]">
                      {ev.zone_code.replaceAll('_', ' ')} •{' '}
                      <strong className="text-[#111317]">{ev.est_weight_kg} kg</strong> •{' '}
                      {ev.material_stream === 'CBAM_SCRAP_METAL' ? 'CBAM Metal' : 'Plastic'}
                    </p>
                  </div>
                </div>

                {ev.i_gate_confirmed ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#F59E0B]/50 px-3 py-1 text-xs font-bold text-[#111317]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#D97706]" />
                    Gate Confirmed
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleConfirmGate(ev)}
                    className="rounded-xl bg-[#D97706] px-3.5 py-2 text-xs font-bold text-white transition hover:bg-[#27272A]"
                  >
                    Confirm Gate
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
