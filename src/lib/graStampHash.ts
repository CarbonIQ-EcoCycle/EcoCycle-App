import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const LOCAL_HASH_CACHE_KEY = 'ecocycle_gra_stamp_hashes_v1';
const OFFLINE_QUEUE_KEY = 'ecocycle_gra_offline_queue_v1';

export interface GraStampClaimResult {
  status: 'accepted' | 'duplicate' | 'queued_offline' | 'invalid' | 'error';
  stampHash?: string;
  materialCode: 'PET 01';
  clubCode?: string;
  binCode?: string | null;
  estWeightKg?: number;
  message: string;
}

export interface QueuedGraDrop {
  stampHash: string;
  clubCode: string;
  binCode: string | null;
  zoneCode: string;
  estWeightKg: number;
  queuedAt: string;
}

let cachedClient: SupabaseClient | null = null;

export function getEcoCyclePublicSupabase(): SupabaseClient | null {
  if (cachedClient) return cachedClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  cachedClient = createClient(url, anonKey);
  return cachedClient;
}

export function normalizeGraStampPayload(rawPayload: string): string {
  return rawPayload.trim().replace(/\s+/g, ' ');
}

export async function hashGraExciseStamp(rawPayload: string): Promise<string> {
  const normalized = normalizeGraStampPayload(rawPayload);
  if (normalized.length < 6) {
    throw new Error('Stamp QR/serial is too short to be a valid GRA Excise Tax Stamp.');
  }
  const domainSeparated = `ECOCYCLE_GH_GRA_EXCISE_PET_V1:${normalized}`;
  const bytes = new TextEncoder().encode(domainSeparated);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function readLocalHashSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(LOCAL_HASH_CACHE_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function persistLocalHash(hash: string): void {
  if (typeof window === 'undefined') return;
  const set = readLocalHashSet();
  set.add(hash);
  const trimmed = Array.from(set).slice(-5000);
  window.localStorage.setItem(LOCAL_HASH_CACHE_KEY, JSON.stringify(trimmed));
}

function enqueueOfflineDrop(drop: QueuedGraDrop): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
    const list: QueuedGraDrop[] = raw ? JSON.parse(raw) : [];
    if (!list.some((item) => item.stampHash === drop.stampHash)) {
      list.push(drop);
      window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export async function claimGraExciseBottle(params: {
  rawStampPayload: string;
  clubCode?: string;
  binCode?: string | null;
  zoneCode?: string;
  estWeightKg?: number;
}): Promise<GraStampClaimResult> {
  const clubCode = params.clubCode || 'CLB-UGL-WALKBY';
  const binCode = params.binCode || null;
  const zoneCode = params.zoneCode || 'UG_LEGON';
  const estWeightKg = params.estWeightKg ?? 0.025;

  let stampHash: string;
  try {
    stampHash = await hashGraExciseStamp(params.rawStampPayload);
  } catch (err) {
    return {
      status: 'invalid',
      materialCode: 'PET 01',
      message: err instanceof Error ? err.message : 'Invalid GRA stamp input.',
    };
  }

  const localHashes = readLocalHashSet();
  if (localHashes.has(stampHash)) {
    return {
      status: 'duplicate',
      stampHash,
      materialCode: 'PET 01',
      message: 'Already scanned on this device. Duplicate bottle blocked locally.',
    };
  }

  const supabase = getEcoCyclePublicSupabase();
  const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;

  if (!supabase || isOffline) {
    persistLocalHash(stampHash);
    enqueueOfflineDrop({
      stampHash,
      clubCode,
      binCode,
      zoneCode,
      estWeightKg,
      queuedAt: new Date().toISOString(),
    });
    return {
      status: 'queued_offline',
      stampHash,
      materialCode: 'PET 01',
      clubCode,
      binCode,
      estWeightKg,
      message: 'Offline mode: unique bottle hash locked locally and queued for sync.',
    };
  }

  const { data, error } = await supabase.rpc('claim_gra_pet_stamp', {
    p_stamp_hash: stampHash,
    p_club_code: clubCode,
    p_bin_code: binCode,
    p_zone_code: zoneCode,
    p_est_weight_kg: estWeightKg,
  });

  if (error) {
    return {
      status: 'error',
      stampHash,
      materialCode: 'PET 01',
      message: `Sync check failed: ${error.message}`,
    };
  }

  const payload = (data || {}) as { status?: string; message?: string };
  if (payload.status === 'duplicate') {
    persistLocalHash(stampHash);
    return {
      status: 'duplicate',
      stampHash,
      materialCode: 'PET 01',
      message: payload.message || 'Duplicate GRA Excise Tax Stamp blocked.',
    };
  }

  if (payload.status === 'accepted') {
    persistLocalHash(stampHash);
    return {
      status: 'accepted',
      stampHash,
      materialCode: 'PET 01',
      clubCode,
      binCode,
      estWeightKg,
      message: payload.message || 'Unique PET bottle verified via GRA stamp hash.',
    };
  }

  return {
    status: 'invalid',
    stampHash,
    materialCode: 'PET 01',
    message: payload.message || 'Could not verify stamp payload.',
  };
}

export async function flushQueuedGraDrops(): Promise<number> {
  if (typeof window === 'undefined' || !navigator.onLine) return 0;
  const supabase = getEcoCyclePublicSupabase();
  if (!supabase) return 0;

  const raw = window.localStorage.getItem(OFFLINE_QUEUE_KEY);
  if (!raw) return 0;

  const queue: QueuedGraDrop[] = JSON.parse(raw);
  const remaining: QueuedGraDrop[] = [];
  let syncedCount = 0;

  for (const drop of queue) {
    const { error } = await supabase.rpc('claim_gra_pet_stamp', {
      p_stamp_hash: drop.stampHash,
      p_club_code: drop.clubCode,
      p_bin_code: drop.binCode,
      p_zone_code: drop.zoneCode,
      p_est_weight_kg: drop.estWeightKg,
    });
    if (error) {
      remaining.push(drop);
    } else {
      syncedCount += 1;
    }
  }

  window.localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
  return syncedCount;
}