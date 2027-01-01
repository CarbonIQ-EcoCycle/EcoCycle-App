'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Database,
  RefreshCw,
  Search,
  Unlock,
} from 'lucide-react';
import {
  FINENESS_OPTIONS,
  SEED_GOLD_LOTS,
  calcPureGoldGrams,
  evaluateFourGateLock,
  generatePassportSeal,
  type CleanGoldLot,
  type FinenessGrade,
  type GoldBodCategory,
  type HallmarkedPiece,
} from '@/lib/cleanGoldLedger';
import {
  fetchGoldLedger,
  persistBenchHallmark,
  updateGoldLotFlags,
  verifyPublicPassport,
} from '@/lib/goldBridge';
import QRCode from 'qrcode';

export default function CleanGoldProvenancePage() {
  const [lots, setLots] = useState<CleanGoldLot[]>(SEED_GOLD_LOTS);
  const [selectedLotId, setSelectedLotId] = useState<string>(SEED_GOLD_LOTS[0].lotId);

  const [workshopName, setWorkshopName] = useState('Adinkra Heritage Goldsmiths (Osu)');
  const [workshopCat, setWorkshopCat] = useState<GoldBodCategory>('CATEGORY_A_ARTISAN');
  const [itemName, setItemName] = useState('18K Adinkra Signet Ring');
  const [grossGrams, setGrossGrams] = useState<number>(12.0);
  const [fineness, setFineness] = useState<FinenessGrade>(750);
  const [benchFilingsGrams, setBenchFilingsGrams] = useState<number>(0.25);

  const [mintedPieces, setMintedPieces] = useState<HallmarkedPiece[]>([]);
  const [activePassport, setActivePassport] = useState<HallmarkedPiece | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [ledgerMode, setLedgerMode] = useState<'supabase-live' | 'local-demo'>('local-demo');
  const [syncing, setSyncing] = useState<boolean>(false);
  const [minting, setMinting] = useState<boolean>(false);
  const [lookupId, setLookupId] = useState<string>('');
  const [passportQrUrl, setPassportQrUrl] = useState<string | null>(null);

  const loadFromSupabase = useCallback(async () => {
    setSyncing(true);
    try {
      const res = await fetchGoldLedger();
      setLots(res.lots);
      setMintedPieces(res.pieces);
      setLedgerMode(res.mode);
      if (res.pieces.length > 0) {
        setActivePassport((cur) => cur ?? res.pieces[0]);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  useEffect(() => {
    void loadFromSupabase();
  }, [loadFromSupabase]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const q = new URLSearchParams(window.location.search).get('verify');
    if (!q) return;
    const clean = q.trim().toUpperCase();
    setLookupId(clean);
    void verifyPublicPassport(clean).then((res) => {
      if (res.piece) {
        setActivePassport(res.piece);
        setStatusMsg(`QR Verified ${res.piece.passportId} live from v_public_gold_passport.`);
      } else if (res.error) {
        setStatusMsg(res.error);
      }
    });
  }, []);

  useEffect(() => {
    if (!activePassport) {
      setPassportQrUrl(null);
      return;
    }
    const origin =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : 'https://eco-cycle-app-iota.vercel.app';
    const verifyUrl = `${origin}/gold?verify=${encodeURIComponent(activePassport.passportId)}`;
    let cancelled = false;
    QRCode.toDataURL(verifyUrl, {
      width: 176,
      margin: 1,
      color: { dark: '#111317', light: '#FFFFFF' },
    })
      .then((url) => {
        if (!cancelled) setPassportQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPassportQrUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activePassport]);

  const activeLot = useMemo(
    () => lots.find((l) => l.lotId === selectedLotId) ?? lots[0],
    [lots, selectedLotId]
  );

  const usedPureForLot = useMemo(
    () =>
      Number(
        mintedPieces
          .filter((p) => p.lotId === activeLot.lotId)
          .reduce((acc, p) => acc + p.pureGoldConsumedGrams + (p.benchFilingsGrams ?? 0), 0)
          .toFixed(3)
      ),
    [mintedPieces, activeLot.lotId]
  );

  const gate = useMemo(
    () =>
      evaluateFourGateLock(
        activeLot,
        usedPureForLot,
        benchFilingsGrams,
        grossGrams,
        fineness
      ),
    [activeLot, usedPureForLot, benchFilingsGrams, grossGrams, fineness]
  );

  const utilizationPct = Math.min(
    100,
    Math.round(((usedPureForLot + benchFilingsGrams) / Math.max(0.01, activeLot.inputPureGoldGrams)) * 100)
  );

  async function toggleLotFlag(
    field: 'forestReserveOverlap' | 'riverBufferClear' | 'sentinelTurbidityClear' | 'independentAuditSigned'
  ) {
    const nextVal = !activeLot[field];
    setLots((prev) =>
      prev.map((l) => (l.lotId === activeLot.lotId ? { ...l, [field]: nextVal } : l))
    );
    const res = await updateGoldLotFlags(activeLot.lotId, { [field]: nextVal });
    if (res.synced) {
      setStatusMsg(`Updated ${activeLot.lotId} (${field} = ${String(nextVal)}) in Supabase.`);
    }
  }

  async function handleMintHallmark() {
    if (gate.iCleanGold !== 1) {
      setStatusMsg('BLOCKED: All 4 GF-GAM gates must pass before minting a Made-in-Ghana Hallmark.');
      return;
    }

    const pureConsumed = calcPureGoldGrams(grossGrams, fineness);
    const alloyAdded = Number(Math.max(0, grossGrams - pureConsumed).toFixed(3));
    const mintedAt = new Date().toISOString();
    const passportId = `GH-GOLD-${Math.floor(100000 + Math.random() * 900000)}`;
    const sha256Seal = await generatePassportSeal(
      `${passportId}|${activeLot.lotId}|${activeLot.goldBodAssayRef}|${pureConsumed}|${mintedAt}`
    );

    const piece: HallmarkedPiece = {
      passportId,
      lotId: activeLot.lotId,
      lane: activeLot.lane,
      workshopName: workshopName.trim() || 'Licensed Ghanaian Workshop',
      workshopCategory: workshopCat,
      itemName: itemName.trim() || 'Hallmarked Gold Jewellery',
      grossWeightGrams: grossGrams,
      fineness,
      pureGoldConsumedGrams: pureConsumed,
      alloyAddedGrams: alloyAdded,
      benchFilingsGrams,
      districtOrOrigin: activeLot.district,
      auditorId: activeLot.independentAuditorId,
      sha256Seal,
      mintedAt,
    };

    setMinting(true);
    try {
      const saved = await persistBenchHallmark(piece);
      if (!saved.ok) {
        setStatusMsg(`DB 4-GATE TRIGGER REJECTED: ${saved.error ?? 'Unknown error'}`);
        return;
      }
      setMintedPieces((prev) => [piece, ...prev]);
      setActivePassport(piece);
      setLedgerMode(saved.mode);
      setStatusMsg(
        `Hallmark ${passportId} persisted (${saved.mode}) — ${pureConsumed.toFixed(3)} g Au + ${benchFilingsGrams.toFixed(2)} g filings deducted from ${activeLot.lotId}.`
      );
    } finally {
      setMinting(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <section className="rounded-3xl bg-[#111317] p-5 text-white shadow-md sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-2xl space-y-1.5">
            <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-amber-400">
              GHANA GF-GAM PROTOTYPE &bull; ACT 1140 GOLDBOD ALIGNED &bull; ISOLATED LEDGER
            </p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Galamsey-Free Jewellery &amp; Bench Mass-Balance
            </h1>
            <p className="text-xs leading-relaxed text-stone-300 sm:text-sm">
              Enforces the 4-Gate Multiplicative Lock (Geofence &times; Mercury-Free &times; Gram-for-Gram Mass Balance &times; Independent Audit) so illicit gold cannot be melted into Made-in-Ghana hallmarked jewellery. Strictly isolated from EU CBAM scrap metals and GS1 603 plastic EPR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 font-mono text-[11px] font-bold ${
              ledgerMode === 'supabase-live'
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-300'
                : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
            }`}>
              <Database className="h-3.5 w-3.5" />
              {ledgerMode === 'supabase-live' ? 'SUPABASE LIVE' : 'LOCAL DEMO'}
            </span>
            <button
              type="button"
              disabled={syncing}
              onClick={() => void loadFromSupabase()}
              className="inline-flex items-center gap-1 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 font-mono text-[11px] font-bold text-stone-200 hover:border-amber-400 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? 'animate-spin' : ''}`} />
              Sync
            </button>
          </div>
        </div>
      </section>

      {/* Lot Selector Cards */}
      <section className="grid gap-3 md:grid-cols-3">
        {lots.map((lot) => {
          const selected = lot.lotId === activeLot.lotId;
          const isHeirloom = lot.lane === 'RECYCLED_HEIRLOOM_GOLD';
          const isRisky =
            lot.lane === 'GHANA_CLEAN_PRIMARY' &&
            (!lot.riverBufferClear || lot.extractionMethod === 'UNVERIFIED_AMALGAM');
          return (
            <button
              key={lot.lotId}
              type="button"
              onClick={() => {
                setSelectedLotId(lot.lotId);
                setStatusMsg(null);
              }}
              className={`rounded-2xl border p-4 text-left transition ${
                selected
                  ? 'border-[#111317] bg-white ring-2 ring-[#111317]'
                  : 'border-[#D6D3CD] bg-white hover:border-[#D97706]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-extrabold text-[#111317]">{lot.lotId}</span>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                    isHeirloom
                      ? 'bg-sky-100 text-sky-900'
                      : isRisky
                        ? 'bg-red-100 text-red-800'
                        : 'bg-amber-100 text-amber-900'
                  }`}
                >
                  {isHeirloom ? 'HEIRLOOM LANE' : isRisky ? 'GALAMSEY RISK' : 'CLEAN PRIMARY'}
                </span>
              </div>
              <p className="mt-2 flex items-center gap-1 text-xs font-bold text-[#111317]">
                <MapPin className="h-3.5 w-3.5 text-[#D97706]" />
                {lot.district}
              </p>
              <p className="mt-1 font-mono text-xs text-[#57534E] tabular-nums">
                Input: <strong className="text-[#111317]">{lot.inputPureGoldGrams.toFixed(2)} g</strong> pure &bull; Hg {lot.traceHgPpm} ppm
              </p>
            </button>
          );
        })}
      </section>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left: 4-Gate Status + Bench Mass-Balance Minting */}
        <section className="space-y-4 rounded-2xl border border-[#D6D3CD] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7E5E0] pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#111317]">
                Jeweller Bench Mass-Balance &amp; Hallmark Gate
              </h2>
              <p className="font-mono text-[11px] text-[#57534E]">
                Assay: {activeLot.goldBodAssayRef} &bull; License: {activeLot.mineralsCommLicense}
              </p>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-mono text-xs font-extrabold ${
                gate.iCleanGold === 1
                  ? 'bg-[#111317] text-amber-400'
                  : 'bg-red-100 text-red-800'
              }`}
            >
              {gate.iCleanGold === 1 ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              {gate.iCleanGold === 1 ? '4-GATE LOCK PASSED' : 'HALLMARK BLOCKED'}
            </span>
          </div>

          {/* 4-Gate Binary Indicators */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono">
            {[
              { k: 'I_geo', label: 'Geofence', val: gate.iGeo },
              { k: 'I_Hg', label: 'Hg-Free', val: gate.iHgFree },
              { k: 'I_mass', label: 'Mass Bal', val: gate.iMass },
              { k: 'I_audit', label: '3rd Audit', val: gate.iAudit },
            ].map((g) => (
              <div
                key={g.k}
                className={`rounded-xl border p-2.5 text-center ${
                  g.val === 1
                    ? 'border-[#D6D3CD] bg-[#F7F6F2] text-[#111317]'
                    : 'border-red-300 bg-red-50 text-red-800'
                }`}
              >
                <p className="text-[10px] font-bold uppercase text-[#57534E]">{g.k}</p>
                <p className="mt-0.5 text-xs font-extrabold">
                  {g.label}: {g.val}
                </p>
              </div>
            ))}
          </div>

          {/* Interactive Fault-Injection Toggles (For Live Audit Demos) */}
          {activeLot.lane === 'GHANA_CLEAN_PRIMARY' && (
            <div className="rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] p-3 text-xs">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#57534E]">
                Satellite &amp; Auditor Verification Controls (Test Tamper Blocking)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => toggleLotFlag('riverBufferClear')}
                  className="rounded-lg border border-[#D6D3CD] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#111317] hover:border-[#D97706]"
                >
                  100m River Buffer: {activeLot.riverBufferClear ? 'CLEAR' : 'VIOLATED'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleLotFlag('sentinelTurbidityClear')}
                  className="rounded-lg border border-[#D6D3CD] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#111317] hover:border-[#D97706]"
                >
                  Sentinel-2 Plume: {activeLot.sentinelTurbidityClear ? 'CLEAR' : 'ALERT'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleLotFlag('independentAuditSigned')}
                  className="rounded-lg border border-[#D6D3CD] bg-white px-2.5 py-1 font-mono text-[11px] font-bold text-[#111317] hover:border-[#D97706]"
                >
                  OECD Auditor: {activeLot.independentAuditSigned ? 'SIGNED' : 'UNVERIFIED'}
                </button>
              </div>
            </div>
          )}

          {/* Gram-for-Gram Mass Balance Bar */}
          <div className="rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] p-3.5 font-mono">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#111317]">CLEAN GOLD BENCH LEDGER</span>
              <span className="tabular-nums font-extrabold text-[#111317]">
                {gate.remainingPureGrams.toFixed(3)} g remaining / {activeLot.inputPureGoldGrams.toFixed(2)} g input
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#D6D3CD]">
              <div
                className={`h-full transition-all ${gate.iMass === 0 ? 'bg-red-600' : 'bg-[#D97706]'}`}
                style={{ width: `${utilizationPct}%` }}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-[#57534E] tabular-nums">
              Hallmarked pure gold: {usedPureForLot.toFixed(3)} g &bull; Bench filings: {benchFilingsGrams.toFixed(2)} g &bull; Proposed piece requires: <strong className="text-[#111317]">{gate.requiredPureGrams.toFixed(3)} g</strong> pure gold
            </p>
          </div>

          {/* Workshop & Piece Inputs */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="eco-page-input" className="block font-mono text-[10px] font-bold uppercase text-[#57534E]">
                Licensed Workshop (Act 1140)
              </label>
              <input id="eco-page-input" name="eco-page-input"
                value={workshopName}
                onChange={(e) => setWorkshopName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-bold text-[#111317]"
              />
            </div>
            <div>
              <label htmlFor="eco-page-select" className="block font-mono text-[10px] font-bold uppercase text-[#57534E]">
                GoldBod Fabricator License
              </label>
              <select id="eco-page-select" name="eco-page-select"
                value={workshopCat}
                onChange={(e) => setWorkshopCat(e.target.value as GoldBodCategory)}
                className="mt-1 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-bold text-[#111317]"
              >
                <option value="CATEGORY_A_ARTISAN">Category A — Small-Scale Ghanaian Artisan</option>
                <option value="CATEGORY_B_MEDIUM">Category B — Medium Ghanaian Manufacturer</option>
                <option value="CATEGORY_C_LARGE">Category C — Large-Scale Fabricator</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="eco-page-input-1" className="block font-mono text-[10px] font-bold uppercase text-[#57534E]">
                Piece Description
              </label>
              <input id="eco-page-input-1" name="eco-page-input-1"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-bold text-[#111317]"
              />
            </div>
            <div>
              <label htmlFor="eco-page-input-2" className="block font-mono text-[10px] font-bold uppercase text-[#57534E]">
                Piece Gross Weight (g)
              </label>
              <input id="eco-page-input-2" name="eco-page-input-2"
                type="number"
                step="0.5"
                min="0.5"
                value={grossGrams}
                onChange={(e) => setGrossGrams(Number(e.target.value) || 0)}
                className="mt-1 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 font-mono text-xs font-bold tabular-nums text-[#111317]"
              />
            </div>
            <div>
              <label htmlFor="eco-page-select-3" className="block font-mono text-[10px] font-bold uppercase text-[#57534E]">
                Assay Fineness
              </label>
              <select id="eco-page-select-3" name="eco-page-select-3"
                value={fineness}
                onChange={(e) => setFineness(Number(e.target.value) as FinenessGrade)}
                className="mt-1 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-bold text-[#111317]"
              >
                {FINENESS_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-[#D6D3CD] bg-white px-3 py-2">
            <label htmlFor="eco-page-input-4" className="font-mono text-[11px] font-bold text-[#57534E]">
              Per-Piece Bench Filings / Scrap Loss (g):
            </label>
            <input id="eco-page-input-4" name="eco-page-input-4"
              type="number"
              step="0.25"
              min="0"
              value={benchFilingsGrams}
              onChange={(e) => setBenchFilingsGrams(Number(e.target.value) || 0)}
              className="w-24 rounded-lg border border-[#D6D3CD] bg-[#F7F6F2] px-2.5 py-1 font-mono text-xs font-bold tabular-nums text-[#111317]"
            />
          </div>

          {/* Block Reasons + Punitive Reclamation Levy */}
          {gate.blockReasons.length > 0 && (
            <div className="space-y-1.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs text-red-900">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 shrink-0 text-red-600" />
                GF-GAM Anti-Laundering Block Triggered
              </div>
              <ul className="list-disc pl-5 space-y-0.5 text-[11px]">
                {gate.blockReasons.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
              {gate.reclamationLevyGhs > 0 && (
                <p className="mt-2 rounded bg-red-100 px-2.5 py-1.5 font-mono text-[11px] font-extrabold text-red-900 tabular-nums">
                  Indicative 15% Ecological Reclamation Levy (unprovenanced gold): GHS {gate.reclamationLevyGhs.toLocaleString()}
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={gate.iCleanGold !== 1 || minting}
            onClick={() => void handleMintHallmark()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111317] px-5 py-3.5 text-sm font-extrabold text-white transition hover:bg-[#27272A] disabled:opacity-40"
          >
            <Award className="h-4 w-4 text-amber-400" />
            {activeLot.lane === 'RECYCLED_HEIRLOOM_GOLD'
              ? 'Mint Verified Recycled Heirloom Passport'
              : 'Mint Made-in-Ghana Clean-Gold Hallmark'}
          </button>

          {statusMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] p-3 text-xs font-semibold text-[#111317]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <span>{statusMsg}</span>
            </div>
          )}
        </section>

        {/* Right: Digital Jewellery Passport Verifier */}
        <section className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-[#111317] bg-[#111317] p-5 text-white shadow-md">
            <div className="flex items-center justify-between gap-2 border-b border-stone-800 pb-3">
              <div className="flex items-center gap-2">
                <QrCode className="h-5 w-5 text-amber-400" />
                <h2 className="text-sm font-extrabold uppercase tracking-wider">
                  Buyer Jewellery Passport
                </h2>
              </div>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                ZERO MINER PII
              </span>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await verifyPublicPassport(lookupId);
                if (res.piece) {
                  setActivePassport(res.piece);
                  setStatusMsg(`Verified ${res.piece.passportId} live from v_public_gold_passport.`);
                } else if (res.error) {
                  setStatusMsg(res.error);
                }
              }}
              className="mt-3 flex gap-2"
            >
              <input id="eco-page-verify-gh-gold-xxxxxx-live" name="eco-page-verify-gh-gold-xxxxxx-live" aria-label={"Verify GH-GOLD-XXXXXX live..."}
                value={lookupId}
                onChange={(e) => setLookupId(e.target.value.toUpperCase())}
                placeholder="Verify GH-GOLD-XXXXXX live..."
                className="flex-1 rounded-lg border border-stone-700 bg-[#0A0C10] px-2.5 py-1.5 font-mono text-xs text-white placeholder:text-stone-500 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 font-mono text-xs font-extrabold text-[#111317] hover:bg-amber-400"
              >
                <Search className="h-3.5 w-3.5" />
                Verify
              </button>
            </form>

            {activePassport ? (
              <div className="mt-4 space-y-3 font-mono text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-400">PASSPORT ID</span>
                  <span className="font-extrabold text-amber-400">{activePassport.passportId}</span>
                </div>
                <div>
                  <p className="font-sans text-base font-extrabold text-white">
                    {activePassport.itemName}
                  </p>
                  <p className="font-sans text-xs text-stone-400">{activePassport.workshopName}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-800 bg-[#0A0C10] p-3 tabular-nums">
                  <div>
                    <span className="text-[10px] text-stone-500">GROSS / FINENESS</span>
                    <p className="font-bold text-white">
                      {activePassport.grossWeightGrams.toFixed(2)} g ({activePassport.fineness})
                    </p>
                  </div>
                  <div>
                    <span className="text-[10px] text-stone-500">PURE GOLD LOCKED</span>
                    <p className="font-bold text-amber-400">
                      {activePassport.pureGoldConsumedGrams.toFixed(3)} g
                    </p>
                  </div>
                  <div className="col-span-2 border-t border-stone-800 pt-2">
                    <span className="text-[10px] text-stone-500">PROVENANCE LANE &amp; ORIGIN</span>
                    <p className="font-bold text-sky-300">
                      {activePassport.lane} &bull; {activePassport.districtOrOrigin}
                    </p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] text-stone-500">INDEPENDENT AUDITOR</span>
                    <p className="text-stone-200">{activePassport.auditorId}</p>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] text-stone-500">SHA-256 PASSPORT SEAL</span>
                    <p className="break-all text-[11px] text-amber-300">{activePassport.sha256Seal}</p>
                  </div>
                </div>
                {passportQrUrl && (
                  <div className="flex items-center gap-3 rounded-xl border border-stone-800 bg-[#0A0C10] p-3">
                    <img
                      src={passportQrUrl}
                      alt={`QR Passport ${activePassport.passportId}`}
                      className="h-24 w-24 shrink-0 rounded-lg bg-white p-1"
                    />
                    <div className="space-y-1.5 text-[11px]">
                      <p className="font-bold text-white">Scannable Buyer QR (Offline)</p>
                      <p className="font-sans text-stone-400">
                        Scan with any phone camera to auto-verify this hallmark against the PII-free GoldBod ledger.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/gold?verify=${encodeURIComponent(activePassport.passportId)}`;
                          void navigator.clipboard?.writeText(url);
                          setStatusMsg(`Copied verification link for ${activePassport.passportId}.`);
                        }}
                        className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-300 hover:bg-amber-500/25"
                      >
                        Copy Verify Link
                      </button>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-[11px] text-sky-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  Verified Galamsey-Free &amp; OECD Due-Diligence Ready
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <Scale className="mx-auto h-8 w-8 text-stone-600" />
                <p className="mt-2 text-xs text-stone-400">
                  Mint a hallmarked piece on the left to inspect its cryptographic buyer passport.
                </p>
              </div>
            )}
          </div>

          {/* Minted Ledger List */}
          <div className="rounded-2xl border border-[#D6D3CD] bg-white p-4">
            <h3 className="font-mono text-xs font-extrabold uppercase tracking-wider text-[#111317]">
              Workshop Hallmarked Pieces ({mintedPieces.length})
            </h3>
            {mintedPieces.length === 0 ? (
              <p className="mt-2 text-xs text-[#57534E]">
                No pieces minted in this session yet. Try minting 5 pieces of 12 g (18K) from lot <span className="font-mono font-bold">GB-2026-TKW-0418</span> to watch Gate 3 block excess weight automatically.
              </p>
            ) : (
              <div className="mt-2.5 space-y-2">
                {mintedPieces.map((p) => (
                  <button
                    key={p.passportId}
                    type="button"
                    onClick={() => setActivePassport(p)}
                    className="flex w-full items-center justify-between rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] px-3 py-2 text-left text-xs hover:border-[#111317]"
                  >
                    <div>
                      <p className="font-bold text-[#111317]">{p.itemName}</p>
                      <p className="font-mono text-[10px] text-[#57534E]">
                        {p.passportId} &bull; {p.lotId}
                      </p>
                    </div>
                    <span className="font-mono font-extrabold tabular-nums text-[#111317]">
                      {p.pureGoldConsumedGrams.toFixed(2)} g Au
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}