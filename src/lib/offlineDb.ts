import Dexie, { type Table } from 'dexie';
import { supabase } from './supabase';
import type {
  BatchStatus,
  MaterialClassId,
  MaterialStream,
  SurchargeBucket,
  ThermalIntegrity
} from './taxonomy';

export interface LocalCollectorBatch {
  batch_uuid: string;
  collector_id: string;
  material_stream: MaterialStream;
  zone_code: string;
  status: BatchStatus;
  est_total_weight_kg: number;
  verified_batch_kg: number | null;
  discrepancy_pct: number | null;
  synced: 0 | 1;
  created_at: string;
}

export interface LocalWasteEvent {
  event_uuid: string;
  batch_uuid: string | null;
  material_class: MaterialClassId;
  material_stream: MaterialStream;
  zone_code: string;
  est_weight_kg: number;
  dispatchable: boolean;
  surcharge_bucket: SurchargeBucket | null;
  thermal_integrity: ThermalIntegrity | null;
  i_gate_confirmed: boolean;
  i_hub_verified: boolean;
  allocated_verified_kg: number | null;
  synced: 0 | 1;
  created_at: string;
}

class EcoCycleOfflineDB extends Dexie {
  collector_batches!: Table<LocalCollectorBatch, string>;
  waste_events!: Table<LocalWasteEvent, string>;

  constructor() {
    super('EcoCycleOfflineDB');
    this.version(1).stores({
      collector_batches: 'batch_uuid, status, material_stream, synced',
      waste_events: 'event_uuid, batch_uuid, material_stream, synced'
    });
  }
}

export const db = new EcoCycleOfflineDB();

export async function verifyBatchOffline(
  batchUuid: string,
  verifiedBatchKg: number,
  tolerancePct = 15.0
): Promise<{ status: BatchStatus; estSum: number; discrepancyPct: number }> {
  const childEvents = await db.waste_events
    .where('batch_uuid')
    .equals(batchUuid)
    .filter((e) => e.i_gate_confirmed)
    .toArray();

  const estSum = childEvents.reduce((acc, e) => acc + e.est_weight_kg, 0);
  if (estSum <= 0) {
    throw new Error('No gate-confirmed pickups attached to this batch.');
  }

  const discrepancyPct = Number(
    ((Math.abs(verifiedBatchKg - estSum) / estSum) * 100).toFixed(2)
  );
  const status: BatchStatus =
    discrepancyPct <= tolerancePct ? 'VERIFIED' : 'DISCREPANCY_REVIEW';

  await db.transaction('rw', db.collector_batches, db.waste_events, async () => {
    await db.collector_batches.update(batchUuid, {
      status,
      est_total_weight_kg: estSum,
      verified_batch_kg: verifiedBatchKg,
      discrepancy_pct: discrepancyPct,
      synced: 0
    });

    if (status === 'VERIFIED') {
      for (const ev of childEvents) {
        const share = Number(((ev.est_weight_kg / estSum) * verifiedBatchKg).toFixed(2));
        await db.waste_events.update(ev.event_uuid, {
          i_hub_verified: true,
          allocated_verified_kg: share,
          synced: 0
        });
      }
    }
  });

  return { status, estSum, discrepancyPct };
}

export async function syncOfflineQueue(): Promise<{ syncedBatches: number; syncedEvents: number }> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { syncedBatches: 0, syncedEvents: 0 };
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')) {
    throw new Error('Supabase URL not configured yet');
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id ?? null;

  let syncedBatches = 0;
  let syncedEvents = 0;

  // Pass 1: Parent manifests (requires authenticated collector)
  if (userId) {
    const pendingBatches = await db.collector_batches.where('synced').equals(0).toArray();
    for (const batch of pendingBatches) {
      const { synced: _omit, ...payload } = batch;
      const { error } = await supabase
        .from('collector_batches')
        .upsert({ ...payload, collector_id: userId }, { onConflict: 'batch_uuid' });
      if (error) throw error;

      if (batch.verified_batch_kg === null) {
        await db.collector_batches.update(batch.batch_uuid, { synced: 1 });
        syncedBatches++;
      }
    }
  }

  // Pass 2: Child pickup events (anonymous scans use ignoreDuplicates; gate-confirmed require login)
  const pendingEvents = await db.waste_events.where('synced').equals(0).toArray();
  for (const ev of pendingEvents) {
    const { synced: _omit, ...payload } = ev;
    if (ev.batch_uuid === null && !ev.i_gate_confirmed) {
      const { error } = await supabase
        .from('waste_events')
        .upsert(payload, { onConflict: 'event_uuid', ignoreDuplicates: true });
      if (error) throw error;
      await db.waste_events.update(ev.event_uuid, { synced: 1 });
      syncedEvents++;
    } else if (userId) {
      const { error } = await supabase
        .from('waste_events')
        .upsert(payload, { onConflict: 'event_uuid' });
      if (error) throw error;
      await db.waste_events.update(ev.event_uuid, { synced: 1 });
      syncedEvents++;
    }
  }

  // Pass 3: Server-authoritative Stage-2 Hub Weighbridge RPC (requires HUB_WEIGHBRIDGE role)
  if (userId) {
    const pendingWeighs = await db.collector_batches
      .where('synced')
      .equals(0)
      .filter((b) => b.verified_batch_kg !== null)
      .toArray();

    for (const batch of pendingWeighs) {
      const { error } = await supabase.rpc('verify_collector_batch', {
        p_batch_uuid: batch.batch_uuid,
        p_verified_batch_kg: batch.verified_batch_kg,
        p_tolerance_pct: 15.0
      });
      if (error) throw error;

      await db.collector_batches.update(batch.batch_uuid, { synced: 1 });
      syncedBatches++;
    }
  }

  return { syncedBatches, syncedEvents };
}
