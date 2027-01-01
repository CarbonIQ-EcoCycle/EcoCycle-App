'use client';

import React, { useEffect, useRef, useState } from 'react';
import { QrCode, ShieldCheck, AlertTriangle, Camera, X, Recycle } from 'lucide-react';
import {
  claimGraExciseBottle,
  flushQueuedGraDrops,
  type GraStampClaimResult,
} from '@/lib/graStampHash';

const DEFAULT_CLUBS = [
  { code: 'CLB-UGL-GAYO', label: 'GAYO Eco Club (UG Legon)' },
  { code: 'CLB-GH-ZOOMKIDS', label: 'Zoomkids Club' },
  { code: 'CLB-ACC-FAFALI', label: 'Fafali Environmental Club' },
  { code: 'CLB-UGL-WALKBY', label: 'UG Legon Walk-By Drop' },
];

const DEFAULT_BINS = [
  { code: '', label: 'General Pickup / No Fixed Bin' },
  { code: 'BIN-UGL-NIGHTMKT-01', label: 'UG Night Market Bin (#01)' },
  { code: 'BIN-UGL-BUSH-01', label: 'Bush Canteen Bin (#01)' },
  { code: 'BIN-UGL-PENT-01', label: 'Pentagon Hostel Bin (#01)' },
];

interface BarcodeResult {
  rawValue?: string;
}

interface BarcodeDetectorLike {
  detect: (source: ImageBitmapSource) => Promise<BarcodeResult[]>;
}

declare global {
  interface Window {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike;
  }
}

export interface GraStampQrGateProps {
  onBottleVerified?: (result: GraStampClaimResult) => void;
}

export default function GraStampQrGate({ onBottleVerified }: GraStampQrGateProps) {
  const [clubCode, setClubCode] = useState('CLB-UGL-GAYO');
  const [binCode, setBinCode] = useState('BIN-UGL-NIGHTMKT-01');
  const [manualStamp, setManualStamp] = useState('');
  const [scanning, setScanning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<GraStampClaimResult | null>(null);
  const [cameraError, setCameraError] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    flushQueuedGraDrops().catch(() => undefined);
    const onOnline = () => {
      flushQueuedGraDrops().catch(() => undefined);
    };
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('online', onOnline);
      stopCamera();
    };
  }, []);

  function stopCamera() {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }

  async function processStamp(rawPayload: string) {
    setBusy(true);
    setResult(null);
    try {
      const res = await claimGraExciseBottle({
        rawStampPayload: rawPayload,
        clubCode,
        binCode: binCode || null,
        zoneCode: 'UG_LEGON',
        estWeightKg: 0.025,
      });
      setResult(res);
      if (res.status === 'accepted' || res.status === 'queued_offline') {
        setManualStamp('');
        onBottleVerified?.(res);
      }
    } finally {
      setBusy(false);
    }
  }

  async function startQrCamera() {
    setCameraError(null);
    setResult(null);

    if (typeof window === 'undefined' || !window.BarcodeDetector) {
      setCameraError(
        'Native browser QR scanner is unavailable here. Enter or paste the GRA stamp serial below.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });
      streamRef.current = stream;
      setScanning(true);

      const detector = new window.BarcodeDetector({ formats: ['qr_code', 'data_matrix'] });

      const tick = async () => {
        if (!videoRef.current || !streamRef.current) return;
        if (videoRef.current.readyState >= 2) {
          try {
            const codes = await detector.detect(videoRef.current);
            const first = codes.find((c) => c.rawValue && c.rawValue.trim().length >= 6);
            if (first?.rawValue) {
              stopCamera();
              await processStamp(first.rawValue);
              return;
            }
          } catch {
            // Continue frame loop
          }
        }
        rafRef.current = requestAnimationFrame(tick);
      };

      requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          videoRef.current.play().catch(() => undefined);
          rafRef.current = requestAnimationFrame(tick);
        }
      });
    } catch {
      setCameraError('Camera access denied or unavailable. Use manual stamp entry below.');
      stopCamera();
    }
  }

  return (
    <section className="rounded-2xl border border-[#D97706]/25 bg-white p-5 text-[#111317] shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#D97706]">
            <QrCode className="h-4 w-4" />
            <span>QR-First PET Fast Lane (Zero AI Cost)</span>
          </div>
          <h2 className="mt-1 text-lg font-bold">GRA Excise Tax Stamp Deduplication</h2>
          <p className="mt-1 text-xs text-[#111317]/75">
            Scan the bottle&apos;s GRA Excise Stamp QR to confirm PET 01 offline and block duplicate
            claims before calling Vision AI.
          </p>
        </div>
        <Recycle className="h-6 w-6 shrink-0 text-[#D97706]" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold">
          Sanitation Club
          <select id="eco-grastampqrgate-select" name="eco-grastampqrgate-select"
            value={clubCode}
            onChange={(e) => setClubCode(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#111317]/20 bg-[#F7FAF8] px-3 py-2 text-xs font-medium"
          >
            {DEFAULT_CLUBS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block text-xs font-semibold">
          Walk-By Digital Drop Bin
          <select id="eco-grastampqrgate-select-1" name="eco-grastampqrgate-select-1"
            value={binCode}
            onChange={(e) => setBinCode(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[#111317]/20 bg-[#F7FAF8] px-3 py-2 text-xs font-medium"
          >
            {DEFAULT_BINS.map((b) => (
              <option key={b.code || 'none'} value={b.code}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {scanning ? (
        <div className="relative mt-4 overflow-hidden rounded-xl border border-[#D97706] bg-black">
          <video ref={videoRef} playsInline muted className="h-56 w-full object-cover" />
          <button
            type="button"
            onClick={stopCamera}
            className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-white"
          >
            <X className="h-3.5 w-3.5" /> Close
          </button>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={startQrCamera}
            className="inline-flex items-center gap-2 rounded-xl bg-[#111317] px-4 py-2 text-xs font-semibold text-white hover:bg-[#D97706] disabled:opacity-50"
          >
            <Camera className="h-4 w-4" />
            Scan GRA Bottle QR
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (manualStamp.trim()) processStamp(manualStamp);
        }}
        className="mt-3 flex gap-2"
      >
        <input id="eco-grastampqrgate-or-enter-paste-gra-stamp-ser" name="eco-grastampqrgate-or-enter-paste-gra-stamp-ser" aria-label={"Or enter/paste GRA stamp serial (e.g., GH-26-XXXX...)"}
          type="text"
          value={manualStamp}
          onChange={(e) => setManualStamp(e.target.value)}
          placeholder="Or enter/paste GRA stamp serial (e.g., GH-26-XXXX...)"
          className="flex-1 rounded-xl border border-[#111317]/20 bg-[#F7FAF8] px-3 py-2 text-xs"
        />
        <button
          type="submit"
          disabled={busy || manualStamp.trim().length < 6}
          className="rounded-xl bg-[#D97706] px-4 py-2 text-xs font-semibold text-white hover:bg-[#27272A] disabled:opacity-40"
        >
          {busy ? 'Checking...' : 'Log PET'}
        </button>
      </form>

      {cameraError && <p className="mt-2 text-xs text-amber-800">{cameraError}</p>}

      {result && (
        <div
          className={`mt-3 rounded-xl border p-3 text-xs ${
            result.status === 'accepted' || result.status === 'queued_offline'
              ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2 font-semibold">
            {result.status === 'accepted' || result.status === 'queued_offline' ? (
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-amber-700" />
            )}
            <span>
              {result.status === 'accepted'
                ? 'Unique PET 01 Logged'
                : result.status === 'queued_offline'
                ? 'Queued Offline (Unique Local Hash)'
                : result.status === 'duplicate'
                ? 'Duplicate Bottle Blocked'
                : 'Check Required'}
            </span>
          </div>
          <p className="mt-1">{result.message}</p>
          {result.stampHash && (
            <p className="mt-1 font-mono text-[10px] opacity-75">
              Local SHA-256: {result.stampHash.slice(0, 20)}...
            </p>
          )}
        </div>
      )}

      <p className="mt-3 text-[11px] leading-relaxed text-[#111317]/60">
        Guardrail: Hashes stamp payloads locally for anti-duplicate PET logging only. Never queries
        GRA servers, never verifies tax authenticity, and holds zero funds (Act 987 non-custodial).
      </p>
    </section>
  );
}