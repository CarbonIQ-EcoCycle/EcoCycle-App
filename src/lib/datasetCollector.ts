'use client';

import Dexie, { type Table } from 'dexie';
import type { MaterialClassId } from '@/lib/taxonomy';

export interface PendingTrainingSample {
  eventUuid: string;
  thumbnailBase64: string;
  aiPredictedClass: MaterialClassId | null;
  aiConfidence: number | null;
  aiModel: string | null;
  userFinalClass: MaterialClassId;
  disambiguationTriggered: boolean;
  zoneCode?: string | null;
  surchargeBucket?: string | null;
  thermalIntegrity?: string | null;
  createdAtMs: number;
}

export interface DatasetProgressStats {
  configured: boolean;
  setupNeeded?: boolean;
  error?: string;
  total: number;
  corrected: number;
  targetPerClass: number;
  byClass: Record<string, number>;
}

class DatasetQueueDB extends Dexie {
  pendingSamples!: Table<PendingTrainingSample, string>;

  constructor() {
    super('ecocycle_ml_dataset_queue');
    this.version(1).stores({
      pendingSamples: 'eventUuid, userFinalClass, createdAtMs',
    });
  }
}

let queueDbInstance: DatasetQueueDB | null = null;
function getQueueDb(): DatasetQueueDB | null {
  if (typeof window === 'undefined') return null;
  if (!queueDbInstance) {
    queueDbInstance = new DatasetQueueDB();
  }
  return queueDbInstance;
}

export async function createTrainingThumbnail(
  source: File | Blob | string,
  maxDim = 512,
  quality = 0.78
): Promise<string> {
  const objectUrl =
    typeof source === 'string' ? source : URL.createObjectURL(source);
  const shouldRevoke = typeof source !== 'string';

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image for thumbnail'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    if (shouldRevoke) {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

async function uploadSingleSample(sample: PendingTrainingSample): Promise<boolean> {
  const res = await fetch('/api/dataset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(sample),
  });
  return res.ok;
}

export async function queueAndUploadTrainingSample(
  input: Omit<PendingTrainingSample, 'createdAtMs'>
): Promise<{ status: 'uploaded' | 'queued'; wasCorrected: boolean }> {
  const sample: PendingTrainingSample = {
    ...input,
    createdAtMs: Date.now(),
  };

  const wasCorrected =
    sample.aiPredictedClass !== null &&
    sample.aiPredictedClass !== sample.userFinalClass;

  const db = getQueueDb();
  if (db) {
    await db.pendingSamples.put(sample);
  }

  if (typeof navigator !== 'undefined' && navigator.onLine) {
    try {
      const ok = await uploadSingleSample(sample);
      if (ok) {
        if (db) await db.pendingSamples.delete(sample.eventUuid);
        return { status: 'uploaded', wasCorrected };
      }
    } catch {
      // Stays safely queued in IndexedDB
    }
  }

  return { status: 'queued', wasCorrected };
}

export async function flushPendingDatasetSamples(): Promise<{
  uploaded: number;
  remaining: number;
}> {
  const db = getQueueDb();
  if (!db) return { uploaded: 0, remaining: 0 };

  const items = await db.pendingSamples.toArray();
  if (items.length === 0) return { uploaded: 0, remaining: 0 };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { uploaded: 0, remaining: items.length };
  }

  let uploaded = 0;
  for (const item of items) {
    try {
      const ok = await uploadSingleSample(item);
      if (ok) {
        await db.pendingSamples.delete(item.eventUuid);
        uploaded += 1;
      }
    } catch {
      break;
    }
  }

  const remaining = await db.pendingSamples.count();
  return { uploaded, remaining };
}

export async function getPendingDatasetCount(): Promise<number> {
  const db = getQueueDb();
  if (!db) return 0;
  return db.pendingSamples.count();
}

export async function fetchDatasetProgress(): Promise<DatasetProgressStats | null> {
  try {
    const res = await fetch('/api/dataset', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as DatasetProgressStats;
  } catch {
    return null;
  }
}
