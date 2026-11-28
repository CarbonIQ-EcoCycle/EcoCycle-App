'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  MATERIALS,
  needsMelamineCheck,
  type MaterialClassId,
  type SurchargeBucket,
  type ThermalIntegrity
} from '@/lib/taxonomy';
import { db, syncOfflineQueue } from '@/lib/offlineDb';

async function compressImageToBase64(file: File, maxDim = 1024): Promise<{ base64: string; previewUrl: string }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
  return { base64: dataUrl.split(',')[1], previewUrl: dataUrl };
}

export default function ScanPage() {
  const [zoneCode, setZoneCode] = useState('UG_LEGON_NIGHT_MARKET');
  const [selectedClass, setSelectedClass] = useState<MaterialClassId>('RIGID_PP_PET');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [aiMeta, setAiMeta] = useState<{ confidence: number; reasoning: string } | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [showMelamineModal, setShowMelamineModal] = useState(false);
  const [weightKg, setWeightKg] = useState('');
  const [surcharge, setSurcharge] = useState<SurchargeBucket | null>(null);
  const [integrity, setIntegrity] = useState<ThermalIntegrity | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  const spec = MATERIALS[selectedClass];

  async function handlePhotoSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setClassifying(true);
    setAiMeta(null);
    setStatusMsg('Compressing photo and running Vision classification...');

    try {
      const { base64, previewUrl: url } = await compressImageToBase64(file);
      setPreviewUrl(url);

      const endpoint = process.env.NEXT_PUBLIC_VISION_API_URL || '/api/classify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType: 'image/jpeg' })
      });

      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error || 'Vision unavailable offline—select material class manually below.');
        return;
      }

      const predicted = data.predictedClass as MaterialClassId;
      const confidence = Number(data.confidence ?? 0.5);
      setSelectedClass(predicted);
      setAiMeta({ confidence, reasoning: data.reasoning || '' });

      if (data.isGlossyOrAmbiguousBowl || needsMelamineCheck(predicted, confidence)) {
        setShowMelamineModal(true);
      }
      setStatusMsg('Classified! Review details and save.');
    } catch {
      setStatusMsg('Offline or Vision unreachable—select material class manually and save offline.');
    } finally {
      setClassifying(false);
    }
  }

  async function handleSave() {
    const estWeight = spec.dispatchable ? parseFloat(weightKg) || 0 : 0;
    await db.waste_events.add({
      event_uuid: crypto.randomUUID(),
      batch_uuid: null,
      material_class: spec.id,
      material_stream: spec.stream,
      zone_code: zoneCode,
      est_weight_kg: estWeight,
      dispatchable: spec.dispatchable,
      surcharge_bucket: spec.stream === 'DOMESTIC_PLASTIC_PACKAGING' ? surcharge : null,
      thermal_integrity: spec.stream === 'DOMESTIC_PLASTIC_PACKAGING' ? integrity : null,
      i_gate_confirmed: false,
      i_hub_verified: false,
      allocated_verified_kg: null,
      synced: 0,
      created_at: new Date().toISOString()
    });

    setStatusMsg('Saved locally (offline-safe). Syncing...');
    try {
      const res = await syncOfflineQueue();
      setStatusMsg(`Saved & synced to Supabase (${res.syncedEvents} event(s) pushed).`);
    } catch {
      setStatusMsg('Saved offline in IndexedDB. Will sync automatically once Supabase is connected.');
    }
  }

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">EcoCycle Field Scanner</h1>
        <Link href="/" className="text-xs underline">Home</Link>
      </div>

      <label className="block rounded-lg border-2 border-dashed p-4 text-center cursor-pointer hover:bg-gray-50">
        <span className="font-medium text-sm">
          {classifying ? 'Analyzing photo...' : 'Tap to Capture Packaging or Scrap Photo'}
        </span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handlePhotoSelected}
          disabled={classifying}
          className="hidden"
        />
      </label>

      {previewUrl && (
        <img
          src={previewUrl}
          alt="Captured item preview"
          className="h-44 w-full rounded-lg border object-cover"
        />
      )}

      {aiMeta && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-900">
          <p className="font-semibold">
            AI Confidence: {Math.round(aiMeta.confidence * 100)}%
          </p>
          <p>{aiMeta.reasoning}</p>
        </div>
      )}

      <div className="space-y-2 rounded-lg border p-4">
        <label className="block text-sm font-medium">Zone Code (Zero PII)</label>
        <input
          value={zoneCode}
          onChange={(e) => setZoneCode(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
        />

        <label className="block text-sm font-medium">Material Class (11-Class Taxonomy)</label>
        <select
          value={selectedClass}
          onChange={(e) => setSelectedClass(e.target.value as MaterialClassId)}
          className="w-full rounded border px-3 py-2 text-sm"
        >
          {Object.values(MATERIALS).map((m) => (
            <option key={m.id} value={m.id}>
              {m.displayName} ({m.stream})
            </option>
          ))}
        </select>

        <p className="text-xs text-gray-600">{spec.prepGuidance}</p>

        {spec.dispatchable && (
          <div>
            <label className="block text-sm font-medium">Estimated Weight (kg)</label>
            <input
              type="number"
              step="0.1"
              placeholder="e.g. 4.5 (price negotiated on-site)"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full rounded border px-3 py-2 text-sm"
            />
          </div>
        )}

        {spec.stream === 'DOMESTIC_PLASTIC_PACKAGING' && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold">Post-Styrofoam Transition Tags (Optional)</p>
            <div className="flex gap-2">
              {(['NONE', 'LOW', 'HIGH'] as SurchargeBucket[]).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSurcharge(b)}
                  className={`rounded border px-2 py-1 text-xs ${
                    surcharge === b ? 'bg-black text-white' : ''
                  }`}
                >
                  {b === 'NONE' ? '0 GHS' : b === 'LOW' ? '1-2 GHS' : '3+ GHS'}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              {(['INTACT', 'SOFTENED_OR_LEAKED'] as ThermalIntegrity[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setIntegrity(t)}
                  className={`rounded border px-2 py-1 text-xs ${
                    integrity === t ? 'bg-black text-white' : ''
                  }`}
                >
                  {t === 'INTACT' ? 'Intact' : 'Softened / Leaked'}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={handleSave}
          className="mt-3 w-full rounded bg-green-700 py-2.5 text-sm font-semibold text-white"
        >
          {spec.dispatchable ? 'List for Nearby Collectors (Offline-Safe)' : 'Log Transition Audit'}
        </button>

        {statusMsg && <p className="text-xs font-medium text-green-800">{statusMsg}</p>}
      </div>

      {showMelamineModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black/50 p-4">
          <div className="max-w-sm rounded-lg bg-white p-4 space-y-3 text-black">
            <h2 className="font-bold">Quick Material Check</h2>
            <p className="text-sm text-gray-700">
              Glossy bowls can look like recyclable plastic. Is this a rigid, brittle dining plate
              (often marked #7, Melamine, or Do Not Microwave)?
            </p>
            <div className="flex flex-col gap-2">
              <button
                onClick={() => {
                  setSelectedClass('BROKEN_MELAMINE_THERMOSET');
                  setShowMelamineModal(false);
                }}
                className="rounded bg-red-600 py-2 text-xs font-semibold text-white"
              >
                Yes — Broken / Discarded Melamine (Block Dispatch)
              </button>
              <button
                onClick={() => {
                  setSelectedClass('REUSABLE_CONTAINER');
                  setShowMelamineModal(false);
                }}
                className="rounded border py-2 text-xs font-semibold"
              >
                Yes — Intact Reusable Bowl
              </button>
              <button
                onClick={() => {
                  setSelectedClass('RIGID_PP_PET');
                  setShowMelamineModal(false);
                }}
                className="rounded border py-2 text-xs font-semibold"
              >
                No — Flexible Plastic Tub (#2 / #5)
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
