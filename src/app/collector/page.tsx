'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { db, syncOfflineQueue, type LocalCollectorBatch, type LocalWasteEvent } from '@/lib/offlineDb';
import type { MaterialStream } from '@/lib/taxonomy';

export default function CollectorPage() {
  const [stream, setStream] = useState<MaterialStream>('DOMESTIC_PLASTIC_PACKAGING');
  const [activeBatch, setActiveBatch] = useState<LocalCollectorBatch | null>(null);
  const [openJobs, setOpenJobs] = useState<LocalWasteEvent[]>([]);
  const [msg, setMsg] = useState('');

  async function refresh() {
    const batches = await db.collector_batches
      .where('status')
      .equals('OPEN')
      .toArray();
    setActiveBatch(batches[0] ?? null);

    const jobs = await db.waste_events
      .filter((e) => e.dispatchable && !e.i_gate_confirmed && e.material_stream === stream)
      .toArray();
    setOpenJobs(jobs.sort((a, b) => b.est_weight_kg - a.est_weight_kg));
  }

  useEffect(() => {
    refresh();
  }, [stream]);

  async function startBatch() {
    const batch: LocalCollectorBatch = {
      batch_uuid: crypto.randomUUID(),
      collector_id: '00000000-0000-0000-0000-000000000001',
      material_stream: stream,
      zone_code: 'UG_LEGON',
      status: 'OPEN',
      est_total_weight_kg: 0,
      verified_batch_kg: null,
      discrepancy_pct: null,
      synced: 0,
      created_at: new Date().toISOString()
    };
    await db.collector_batches.add(batch);
    setMsg(`Opened batch ${batch.batch_uuid}`);
    await refresh();
  }

  async function confirmGatePickup(ev: LocalWasteEvent) {
    if (!activeBatch) return setMsg('Open a collector batch first.');
    if (activeBatch.material_stream !== ev.material_stream) {
      return setMsg('Stream mismatch blocked: keep plastics separate from CBAM scrap metals.');
    }

    await db.waste_events.update(ev.event_uuid, {
      batch_uuid: activeBatch.batch_uuid,
      i_gate_confirmed: true,
      synced: 0
    });

    const newTotal = activeBatch.est_total_weight_kg + ev.est_weight_kg;
    await db.collector_batches.update(activeBatch.batch_uuid, {
      est_total_weight_kg: Number(newTotal.toFixed(2)),
      synced: 0
    });

    setMsg(`Attached ${ev.est_weight_kg} kg to manifest.`);
    await refresh();
  }

  async function sealForHub() {
    if (!activeBatch) return;
    await db.collector_batches.update(activeBatch.batch_uuid, {
      status: 'IN_TRANSIT',
      synced: 0
    });
    setMsg(`Batch sealed for Hub Weighbridge. Copy ID: ${activeBatch.batch_uuid}`);
    try {
      await syncOfflineQueue();
    } catch {
      /* queued offline */
    }
    await refresh();
  }

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Roaming Collector Manifest</h1>
        <Link href="/" className="text-xs underline">Home</Link>
      </div>

      <select
        value={stream}
        onChange={(e) => setStream(e.target.value as MaterialStream)}
        className="w-full rounded border px-3 py-2 text-sm"
      >
        <option value="DOMESTIC_PLASTIC_PACKAGING">Domestic Plastic Packaging</option>
        <option value="CBAM_SCRAP_METAL">CBAM Scrap Metal (Iron/Steel/Aluminium)</option>
      </select>

      {activeBatch ? (
        <div className="rounded-lg border bg-gray-50 p-3 space-y-2 text-sm text-black">
          <p className="font-semibold">Active Manifest ({activeBatch.material_stream})</p>
          <p className="font-mono text-xs break-all select-all">{activeBatch.batch_uuid}</p>
          <p>Gate-Confirmed Total: <strong>{activeBatch.est_total_weight_kg} kg</strong></p>
          <button
            onClick={sealForHub}
            className="w-full rounded bg-blue-700 py-2 text-xs font-semibold text-white"
          >
            Seal Manifest for Hub Weighbridge
          </button>
        </div>
      ) : (
        <button
          onClick={startBatch}
          className="w-full rounded bg-black py-2.5 text-sm font-semibold text-white"
        >
          Start New Roaming Batch
        </button>
      )}

      <div className="space-y-2">
        <h2 className="text-sm font-semibold">Open Pickups (Sorted by Weight)</h2>
        {openJobs.length === 0 && <p className="text-xs text-gray-500">No open dispatchable loads.</p>}
        {openJobs.map((job) => (
          <div key={job.event_uuid} className="flex items-center justify-between rounded border p-3">
            <div className="text-xs">
              <p className="font-semibold">{job.material_class}</p>
              <p>{job.zone_code} · {job.est_weight_kg} kg</p>
            </div>
            <button
              onClick={() => confirmGatePickup(job)}
              className="rounded bg-green-700 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Confirm Gate
            </button>
          </div>
        ))}
      </div>

      {msg && <p className="text-xs font-medium text-blue-800 break-all">{msg}</p>}
    </main>
  );
}
