'use client';

import { useState } from 'react';
import Link from 'next/link';
import { syncOfflineQueue, verifyBatchOffline } from '@/lib/offlineDb';

export default function HubWeighbridgePage() {
  const [batchUuid, setBatchUuid] = useState('');
  const [scaleKg, setScaleKg] = useState('');
  const [resultMsg, setResultMsg] = useState('');

  async function handleVerify() {
    const kg = parseFloat(scaleKg);
    if (!batchUuid.trim() || isNaN(kg) || kg <= 0) {
      return setResultMsg('Enter a valid Batch UUID and scale weight (kg).');
    }

    try {
      const outcome = await verifyBatchOffline(batchUuid.trim(), kg, 15.0);
      setResultMsg(
        `Status: ${outcome.status} | Est: ${outcome.estSum} kg vs Scale: ${kg} kg (${outcome.discrepancyPct}% diff)`
      );
      try {
        await syncOfflineQueue();
      } catch {
        /* stays queued offline */
      }
    } catch (err: unknown) {
      setResultMsg(err instanceof Error ? err.message : 'Verification failed.');
    }
  }

  return (
    <main className="mx-auto max-w-md p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Stage-2 Hub Weighbridge Lock</h1>
        <Link href="/" className="text-xs underline">Home</Link>
      </div>
      <p className="text-xs text-gray-600">
        Paste the collector manifest UUID and enter the single bulk scale weight.
        Child pickups unlock only within ±15% mass-balance tolerance.
      </p>

      <div className="space-y-3 rounded-lg border p-4">
        <input
          placeholder="Manifest Batch UUID"
          value={batchUuid}
          onChange={(e) => setBatchUuid(e.target.value)}
          className="w-full rounded border px-3 py-2 font-mono text-xs"
        />
        <input
          type="number"
          step="0.1"
          placeholder="Weighbridge Reading (kg)"
          value={scaleKg}
          onChange={(e) => setScaleKg(e.target.value)}
          className="w-full rounded border px-3 py-2 text-sm"
        />
        <button
          onClick={handleVerify}
          className="w-full rounded bg-green-800 py-2.5 text-sm font-semibold text-white"
        >
          Lock Weighbridge Verification
        </button>

        {resultMsg && <p className="text-xs font-semibold text-gray-900">{resultMsg}</p>}
      </div>
    </main>
  );
}
