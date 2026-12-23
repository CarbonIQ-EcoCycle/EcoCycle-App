'use client';

import { createClient } from '@supabase/supabase-js';
import {
  SEED_GOLD_LOTS,
  type CleanGoldLot,
  type ExtractionMethod,
  type FinenessGrade,
  type GoldBodCategory,
  type GoldLane,
  type HallmarkedPiece,
} from '@/lib/cleanGoldLedger';

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!url || !anonKey || url.includes('placeholder')) return null;
  return createClient(url, anonKey);
}

function mapLotRow(r: Record<string, unknown>): CleanGoldLot {
  return {
    lotId: String(r.lot_id),
    goldBodAssayRef: String(r.goldbod_assay_ref),
    mineralsCommLicense: String(r.minerals_comm_license),
    district: String(r.district),
    lane: r.lane as GoldLane,
    inputPureGoldGrams: Number(r.input_pure_gold_g),
    finenessAssay: Number(r.fineness_assay),
    extractionMethod: r.extraction_method as ExtractionMethod,
    traceHgPpm: Number(r.trace_hg_ppm),
    forestReserveOverlap: Boolean(r.forest_reserve_overlap),
    riverBufferClear: Boolean(r.river_buffer_clear),
    sentinelTurbidityClear: Boolean(r.sentinel_turbidity_clear),
    independentAuditorId: String(r.independent_auditor_id),
    independentAuditSigned: Boolean(r.independent_audit_signed),
    heirloomCustomerKycRef: r.heirloom_kyc_hash ? String(r.heirloom_kyc_hash) : undefined,
  };
}

function mapPieceRow(
  r: Record<string, unknown>,
  lotsById: Map<string, CleanGoldLot>
): HallmarkedPiece {
  const lot = lotsById.get(String(r.lot_id));
  const gross = Number(r.gross_weight_g);
  const pure = Number(r.pure_gold_consumed_g);
  return {
    passportId: String(r.passport_id),
    lotId: String(r.lot_id),
    lane: (r.lane as GoldLane) ?? lot?.lane ?? 'GHANA_CLEAN_PRIMARY',
    workshopName: String(r.workshop_name),
    workshopCategory: r.workshop_category as GoldBodCategory,
    itemName: String(r.item_name),
    grossWeightGrams: gross,
    fineness: Number(r.fineness) as FinenessGrade,
    pureGoldConsumedGrams: pure,
    alloyAddedGrams: Number(Math.max(0, gross - pure).toFixed(3)),
    benchFilingsGrams: Number(r.bench_filings_g ?? 0),
    districtOrOrigin: String(r.district ?? lot?.district ?? 'Ghana'),
    auditorId: String(r.independent_auditor_id ?? lot?.independentAuditorId ?? 'GoldBod Verified'),
    sha256Seal: String(r.sha256_seal),
    mintedAt: String(r.minted_at),
  };
}

export async function fetchGoldLedger(): Promise<{
  lots: CleanGoldLot[];
  pieces: HallmarkedPiece[];
  mode: 'supabase-live' | 'local-demo';
  note?: string;
}> {
  const supabase = getClient();
  if (!supabase) {
    return { lots: SEED_GOLD_LOTS, pieces: [], mode: 'local-demo', note: 'Supabase env not configured.' };
  }

  try {
    const [lotsRes, piecesRes] = await Promise.all([
      supabase.from('gold_clean_lots').select('*').order('created_at', { ascending: true }),
      supabase.from('gold_bench_hallmarks').select('*').order('minted_at', { ascending: false }),
    ]);

    if (lotsRes.error || piecesRes.error || !lotsRes.data || lotsRes.data.length === 0) {
      return {
        lots: SEED_GOLD_LOTS,
        pieces: [],
        mode: 'local-demo',
        note: lotsRes.error?.message || piecesRes.error?.message || 'Run phase4_clean_gold_gfgam.sql in Supabase.',
      };
    }

    const lots = lotsRes.data.map((r) => mapLotRow(r as Record<string, unknown>));
    const lotsById = new Map(lots.map((l) => [l.lotId, l]));
    const pieces = (piecesRes.data ?? []).map((r) =>
      mapPieceRow(r as Record<string, unknown>, lotsById)
    );

    return { lots, pieces, mode: 'supabase-live' };
  } catch (err: unknown) {
    return {
      lots: SEED_GOLD_LOTS,
      pieces: [],
      mode: 'local-demo',
      note: err instanceof Error ? err.message : 'Offline — using local demo ledger.',
    };
  }
}

export async function updateGoldLotFlags(
  lotId: string,
  patch: Partial<{
    forestReserveOverlap: boolean;
    riverBufferClear: boolean;
    sentinelTurbidityClear: boolean;
    independentAuditSigned: boolean;
  }>
): Promise<{ synced: boolean; error?: string }> {
  const supabase = getClient();
  if (!supabase) return { synced: false };

  const dbPatch: Record<string, boolean> = {};
  if (patch.forestReserveOverlap !== undefined) dbPatch.forest_reserve_overlap = patch.forestReserveOverlap;
  if (patch.riverBufferClear !== undefined) dbPatch.river_buffer_clear = patch.riverBufferClear;
  if (patch.sentinelTurbidityClear !== undefined) dbPatch.sentinel_turbidity_clear = patch.sentinelTurbidityClear;
  if (patch.independentAuditSigned !== undefined) dbPatch.independent_audit_signed = patch.independentAuditSigned;

  const { error } = await supabase.from('gold_clean_lots').update(dbPatch).eq('lot_id', lotId);
  return error ? { synced: false, error: error.message } : { synced: true };
}

export async function persistBenchHallmark(
  piece: HallmarkedPiece
): Promise<{ ok: boolean; mode: 'supabase-live' | 'local-demo'; error?: string }> {
  const supabase = getClient();
  if (!supabase) return { ok: true, mode: 'local-demo' };

  const { error } = await supabase.from('gold_bench_hallmarks').insert({
    passport_id: piece.passportId,
    lot_id: piece.lotId,
    workshop_name: piece.workshopName,
    workshop_category: piece.workshopCategory,
    item_name: piece.itemName,
    gross_weight_g: piece.grossWeightGrams,
    fineness: piece.fineness,
    pure_gold_consumed_g: piece.pureGoldConsumedGrams,
    bench_filings_g: piece.benchFilingsGrams,
    sha256_seal: piece.sha256Seal,
    minted_at: piece.mintedAt,
  });

  if (error) {
    return { ok: false, mode: 'supabase-live', error: error.message };
  }
  return { ok: true, mode: 'supabase-live' };
}

export async function verifyPublicPassport(
  passportId: string
): Promise<{ piece: HallmarkedPiece | null; error?: string }> {
  const cleanId = passportId.trim().toUpperCase();
  if (!cleanId) return { piece: null };
  const supabase = getClient();
  if (!supabase) return { piece: null, error: 'Supabase unavailable offline.' };

  const { data, error } = await supabase
    .from('v_public_gold_passport')
    .select('*')
    .eq('passport_id', cleanId)
    .maybeSingle();

  if (error) return { piece: null, error: error.message };
  if (!data) return { piece: null, error: `Passport ${cleanId} not found in public registry.` };

  return { piece: mapPieceRow(data as Record<string, unknown>, new Map()) };
}