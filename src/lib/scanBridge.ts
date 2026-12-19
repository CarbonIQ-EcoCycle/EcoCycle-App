'use client';

import { createClient } from '@supabase/supabase-js';
import type { IdentifierType, MaterialClassId } from '@/lib/taxonomy';
import { db as existingDexie } from '@/lib/offlineDb';

export interface ScanWasteEventInput {
  eventUuid: string;
  materialClass: MaterialClassId;
  materialStream: string;
  zoneCode: string;
  estWeightKg: number;
  dispatchable: boolean;
  surchargeBucket: string | null;
  thermalIntegrity: string | null;
  vehicleVin?: string | null;
  assetIdentifier?: string | null;
  identifierType?: IdentifierType | null;
  hazardFlag?: boolean;
  alloyOrGrade?: string | null;
  assetMetadata?: Record<string, unknown> | null;
}

export async function saveWasteScanEvent(
  input: ScanWasteEventInput
): Promise<{ localSaved: boolean; cloudSynced: boolean }> {
  const nowIso = new Date().toISOString();

  const hasAutoFields = Boolean(
    input.vehicleVin ||
      input.assetIdentifier ||
      input.identifierType ||
      input.hazardFlag ||
      input.alloyOrGrade ||
      (input.assetMetadata && Object.keys(input.assetMetadata).length > 0)
  );

  const autoColumns: Record<string, unknown> = hasAutoFields
    ? {
        vehicle_vin: input.vehicleVin ?? null,
        asset_identifier: input.assetIdentifier ?? null,
        identifier_type: input.identifierType ?? 'VISUAL_ONLY',
        hazard_flag: Boolean(input.hazardFlag),
        alloy_or_grade: input.alloyOrGrade ?? null,
        asset_metadata: input.assetMetadata ?? {},
      }
    : {};

  const snakeRow: Record<string, unknown> = {
    event_uuid: input.eventUuid,
    batch_uuid: null,
    material_class: input.materialClass,
    material_stream: input.materialStream,
    zone_code: input.zoneCode,
    est_weight_kg: input.estWeightKg,
    dispatchable: input.dispatchable,
    surcharge_bucket: input.surchargeBucket,
    thermal_integrity: input.thermalIntegrity,
    i_gate_confirmed: false,
    i_hub_verified: false,
    synced: false,
    created_at: nowIso,
    ...autoColumns,
  };

  let localSaved = false;
  try {
    const tableRef = (
      existingDexie as unknown as Record<
        string,
        { put: (row: Record<string, unknown>) => Promise<unknown> } | undefined
      >
    )['waste_events'];
    if (tableRef && typeof tableRef.put === 'function') {
      await tableRef.put(snakeRow);
    }
    localSaved = true;
  } catch {
    localSaved = false;
  }

  let cloudSynced = false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (url && anonKey && typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const supabase = createClient(url, anonKey);
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user?.id ?? null;

      const { error } = await supabase.from('waste_events').upsert(
        {
          event_uuid: input.eventUuid,
          reporter_id: userId,
          material_class: input.materialClass,
          material_stream: input.materialStream,
          zone_code: input.zoneCode,
          est_weight_kg: input.estWeightKg,
          dispatchable: input.dispatchable,
          surcharge_bucket: input.surchargeBucket,
          thermal_integrity: input.thermalIntegrity,
          i_gate_confirmed: false,
          i_hub_verified: false,
          ...autoColumns,
        },
        { onConflict: 'event_uuid' }
      );
      if (!error) {
        cloudSynced = true;
      }
    } catch {
      cloudSynced = false;
    }
  }

  return { localSaved, cloudSynced };
}