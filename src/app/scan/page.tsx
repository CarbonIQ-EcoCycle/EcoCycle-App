'use client';

import React, { useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  RotateCcw,
  Scale,
  Recycle,
  X,
} from 'lucide-react';
import { MATERIALS, type MaterialClassId } from '@/lib/taxonomy';
import {
  createTrainingThumbnail,
  queueAndUploadTrainingSample,
} from '@/lib/datasetCollector';
import { saveWasteScanEvent } from '@/lib/scanBridge';
import DatasetFlywheelCard from '@/components/DatasetFlywheelCard';
import GraStampQrGate from '@/components/GraStampQrGate';

interface MaterialMeta {
  label: string;
  stream: string;
  dispatchable: boolean;
  guidance: string;
}

const FALLBACK_META: Record<string, MaterialMeta> = {
  EPS_STYROFOAM: {
    label: 'Styrofoam (EPS)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Not recyclable locally. Keep out of open burn piles and log under EPA ban tracking.',
  },
  RIGID_PP_PET: {
    label: 'Rigid Plastic (PP / PET)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: true,
    guidance: 'Rinse oil or stew residue before listing so roaming collectors accept the load.',
  },
  LINED_PAPER_CARTON: {
    label: 'Plastic / Wax-Lined Paper',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Contains thin plastic or wax barrier—keep out of organic compost.',
  },
  UNLINED_AGRI_FIBER: {
    label: 'Unlined Agri-Fiber (Bagasse)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Compostable when unlined and free of plastic resin coatings.',
  },
  ALUMINIUM_FOIL_TRAY: {
    label: 'Aluminium Foil Tray',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    guidance: 'Wipe food scraps clean and bundle for metal collectors.',
  },
  THIN_LDPE_BAG: {
    label: 'Thin Polythene ("Rubber") Bag',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Low resale value when soiled; avoid packing boiling hot food inside.',
  },
  REUSABLE_CONTAINER: {
    label: 'Reusable Container (Intact)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Logged as reusable adoption (ceramic, glass, steel, or intact melamine).',
  },
  BROKEN_MELAMINE_THERMOSET: {
    label: 'Broken Melamine / Ceramic (Non-Recyclable)',
    stream: 'NON_RECYCLABLE_RESIDUAL',
    dispatchable: false,
    guidance: 'Thermoset resin or broken ceramic cannot be remelted. Keep out of plastic sacks and do not burn.',
  },
  SCRAP_IRON: {
    label: 'Scrap Iron',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    guidance: 'Eligible for Stage-2 hub weighbridge provenance logging (EU CBAM metal track).',
  },
  SCRAP_STEEL: {
    label: 'Scrap Steel',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    guidance: 'Eligible for Stage-2 hub weighbridge provenance logging (EU CBAM metal track).',
  },
  SCRAP_ALUMINIUM: {
    label: 'Scrap Aluminium',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    guidance: 'High scrap value; eligible for hub weighbridge provenance logging.',
  },
};

const ALL_CLASS_IDS = Object.keys(MATERIALS) as MaterialClassId[];

const ZONES = [
  { id: 'UG_LEGON', label: 'UG Legon Campus' },
  { id: 'MADINA', label: 'Madina' },
  { id: 'EAST_LEGON', label: 'East Legon' },
  { id: 'OSU', label: 'Osu' },
  { id: 'ACCRA_CENTRAL', label: 'Accra Central' },
];

const SURCHARGE_OPTIONS = [
  { id: 'NONE', label: '0 GHS' },
  { id: 'LOW', label: '1–2 GHS' },
  { id: 'HIGH', label: '3+ GHS' },
];

const THERMAL_OPTIONS = [
  { id: 'INTACT', label: 'Intact' },
  { id: 'SOFTENED_OR_LEAKED', label: 'Softened / Leaked' },
];

function getMaterialMeta(id: MaterialClassId): MaterialMeta {
  const fromTaxonomy = (MATERIALS as unknown as Record<string, Record<string, unknown>>)[id];
  const fb = FALLBACK_META[id] ?? {
    label: id.replaceAll('_', ' '),
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Log material details accurately for local recycling and transition audits.',
  };

  const label =
    (typeof fromTaxonomy?.displayName === 'string' && fromTaxonomy.displayName) ||
    (typeof fromTaxonomy?.label === 'string' && fromTaxonomy.label) ||
    (typeof fromTaxonomy?.name === 'string' && fromTaxonomy.name) ||
    fb.label;

  const stream =
    (typeof fromTaxonomy?.stream === 'string' && fromTaxonomy.stream) ||
    fb.stream;

  const dispatchable =
    typeof fromTaxonomy?.dispatchable === 'boolean'
      ? fromTaxonomy.dispatchable
      : fb.dispatchable;

  const guidance =
    (typeof fromTaxonomy?.prepGuidance === 'string' && fromTaxonomy.prepGuidance) ||
    (typeof fromTaxonomy?.guidance === 'string' && fromTaxonomy.guidance) ||
    fb.guidance;

  return { label, stream, dispatchable, guidance };
}

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function streamBadgeStyle(stream: string): { label: string; className: string } {
  if (stream === 'CBAM_SCRAP_METAL') {
    return {
      label: 'EU CBAM Scrap Metal',
      className: 'bg-[#193B33] text-[#AEEDCB]',
    };
  }
  if (stream === 'NON_RECYCLABLE_RESIDUAL') {
    return {
      label: 'Blocked Residual',
      className: 'bg-rose-100 text-rose-800',
    };
  }
  return {
    label: 'Domestic Packaging',
    className: 'bg-[#AEEDCB]/50 text-[#193B33]',
  };
}

interface VisionPrediction {
  predictedClass: MaterialClassId;
  confidence: number;
  modelUsed: string;
  isGlossyOrAmbiguousBowl: boolean;
  reasoning: string;
}

export default function ScanPage() {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailBase64, setThumbnailBase64] = useState<string | null>(null);

  const [classifying, setClassifying] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<VisionPrediction | null>(null);

  const [selectedClass, setSelectedClass] = useState<MaterialClassId>('RIGID_PP_PET');
  const [showDisambiguation, setShowDisambiguation] = useState(false);
  const [disambiguationUsed, setDisambiguationUsed] = useState(false);

  const [zoneCode, setZoneCode] = useState('UG_LEGON');
  const [weightKg, setWeightKg] = useState('');
  const [surcharge, setSurcharge] = useState<string | null>(null);
  const [thermal, setThermal] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  const [datasetEnabled, setDatasetEnabled] = useState(true);
  const [flywheelRefresh, setFlywheelRefresh] = useState(0);
  const [lastDatasetNote, setLastDatasetNote] = useState<string | null>(null);

  const activeMeta = getMaterialMeta(selectedClass);
  const streamBadge = streamBadgeStyle(activeMeta.stream);
  const isHumanCorrection =
    prediction !== null && prediction.predictedClass !== selectedClass;

  async function handleImagePicked(file: File) {
    setVisionError(null);
    setSaveBanner(null);
    setPrediction(null);
    setDisambiguationUsed(false);

    try {
      // Compress once to a fast 512px JPEG (~40 KB) used for both Vision API and Phase 2 Dataset
      const thumbDataUrl = await createTrainingThumbnail(file, 512, 0.8);
      setPreviewUrl(thumbDataUrl);
      setThumbnailBase64(thumbDataUrl);

      setClassifying(true);
      const endpoint = process.env.NEXT_PUBLIC_VISION_API_URL || '/api/classify';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: thumbDataUrl,
          mimeType: 'image/jpeg',
        }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload?.error || `Vision classification failed (${res.status})`
        );
      }

      const predClass = payload.predictedClass as MaterialClassId;
      const conf = typeof payload.confidence === 'number' ? payload.confidence : 0.5;
      const ambiguous = Boolean(payload.isGlossyOrAmbiguousBowl);

      const nextPrediction: VisionPrediction = {
        predictedClass: predClass,
        confidence: conf,
        modelUsed: typeof payload.modelUsed === 'string' ? payload.modelUsed : 'Gemini Vision',
        isGlossyOrAmbiguousBowl: ambiguous,
        reasoning:
          typeof payload.reasoning === 'string'
            ? payload.reasoning
            : 'Classified via Gemini Vision.',
      };

      setPrediction(nextPrediction);
      setSelectedClass(predClass);

      const needsCheck =
        ambiguous ||
        (conf < 0.78 &&
          (predClass === 'RIGID_PP_PET' ||
            predClass === 'REUSABLE_CONTAINER' ||
            predClass === 'BROKEN_MELAMINE_THERMOSET'));

      if (needsCheck) {
        setShowDisambiguation(true);
        setDisambiguationUsed(true);
      }
    } catch (err: unknown) {
      setVisionError(
        err instanceof Error
          ? `${err.message} — you can still pick the material manually below and save.`
          : 'Vision API unavailable — select the material manually below.'
      );
    } finally {
      setClassifying(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      void handleImagePicked(file);
    }
    e.target.value = '';
  }

  function handleReset() {
    setPreviewUrl(null);
    setThumbnailBase64(null);
    setPrediction(null);
    setVisionError(null);
    setSaveBanner(null);
    setWeightKg('');
    setSurcharge(null);
    setThermal(null);
    setDisambiguationUsed(false);
  }

  async function handleSaveScan() {
    setSaving(true);
    setSaveBanner(null);

    try {
      const eventUuid = generateUuid();
      const parsedKg = activeMeta.dispatchable ? Math.max(0, Number(weightKg) || 0) : 0;

      const { localSaved, cloudSynced } = await saveWasteScanEvent({
        eventUuid,
        materialClass: selectedClass,
        materialStream: activeMeta.stream,
        zoneCode,
        estWeightKg: parsedKg,
        dispatchable: activeMeta.dispatchable,
        surchargeBucket:
          activeMeta.stream === 'DOMESTIC_PLASTIC_PACKAGING' ? surcharge : null,
        thermalIntegrity:
          activeMeta.stream === 'DOMESTIC_PLASTIC_PACKAGING' ? thermal : null,
      });

      let datasetMsg = '';
      if (datasetEnabled && thumbnailBase64) {
        const ds = await queueAndUploadTrainingSample({
          eventUuid,
          thumbnailBase64,
          aiPredictedClass: prediction?.predictedClass ?? null,
          aiConfidence: prediction?.confidence ?? null,
          aiModel: prediction?.modelUsed ?? null,
          userFinalClass: selectedClass,
          disambiguationTriggered: disambiguationUsed,
          zoneCode,
          surchargeBucket: surcharge,
          thermalIntegrity: thermal,
        });

        const correctionTag = ds.wasCorrected ? ' (human correction captured)' : '';
        const statusLabel =
          ds.status === 'uploaded'
            ? `Saved 512px thumbnail to Supabase Storage under ${selectedClass}${correctionTag}.`
            : `Queued 512px thumbnail offline for ${selectedClass}${correctionTag}.`;
        setLastDatasetNote(statusLabel);
        setFlywheelRefresh((n) => n + 1);
        datasetMsg =
          ds.status === 'uploaded'
            ? ' • Training sample uploaded'
            : ' • Training sample queued offline';
      }

      const syncLabel = cloudSynced
        ? 'Synced to Supabase'
        : localSaved
          ? 'Saved to offline queue'
          : 'Logged';

      setSaveBanner(
        `${activeMeta.label} recorded (${syncLabel}${datasetMsg}).`
      );
      setWeightKg('');
      setSurcharge(null);
      setThermal(null);
    } catch (err: unknown) {
      setVisionError(
        err instanceof Error ? err.message : 'Failed to save scan record.'
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <GraStampQrGate />

      {/* Header Banner */}
      <section className="rounded-3xl bg-[#193B33] p-5 text-white shadow-md sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#AEEDCB]">
              01 • AI Material Scanner
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              Snap, Verify &amp; Log
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
              11-class plastic, post-Styrofoam &amp; CBAM metal sorting with ceramic/melamine checks and automatic Phase 2 dataset collection.
            </p>
          </div>
          {previewUrl && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
        </div>
      </section>

      {/* Camera & Upload Viewfinder Card */}
      <section className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm sm:p-5">
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-[#D3DBD6] bg-[#F4F7F5]">
          {previewUrl ? (
            <div className="relative aspect-[4/3] w-full bg-[#132A24]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Scanned material preview"
                className="h-full w-full object-contain"
              />
              {classifying && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#193B33]/75 text-white backdrop-blur-xs">
                  <Loader2 className="h-8 w-8 animate-spin text-[#AEEDCB]" />
                  <p className="text-sm font-bold">Analyzing material class...</p>
                  <p className="text-[11px] text-white/80">
                    Checking plastics, ceramic/melamine &amp; scrap metals
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#193B33] text-[#AEEDCB] shadow-sm">
                <Camera className="h-7 w-7" />
              </div>
              <p className="mt-3 text-sm font-bold text-[#193B33]">
                Capture or upload an item photo
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#5C6B65]">
                Works on phone cameras and laptops. Photos are auto-resized to 512px for fast mobile data and Phase 2 training.
              </p>
            </div>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={classifying}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#193B33] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#306D52] disabled:opacity-60"
          >
            <Camera className="h-4 w-4 text-[#AEEDCB]" />
            Take Photo
          </button>

          <button
            type="button"
            disabled={classifying}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D3DBD6] bg-[#F4F7F5] px-4 py-3 text-sm font-bold text-[#193B33] transition hover:border-[#306D52] hover:bg-[#AEEDCB]/25 disabled:opacity-60"
          >
            <Upload className="h-4 w-4 text-[#306D52]" />
            Upload Photo
          </button>
        </div>

        {visionError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{visionError}</span>
          </div>
        )}
      </section>

      {/* AI Result + Classification & Verification Card */}
      <section className="space-y-4 rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm sm:p-5">
        {prediction && (
          <div className="rounded-xl border border-[#D3DBD6] bg-[#F4F7F5] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#306D52]">
                <Sparkles className="h-3.5 w-3.5" />
                AI Result ({prediction.modelUsed})
              </span>
              <span className="text-xs font-extrabold text-[#193B33]">
                {Math.round(prediction.confidence * 100)}% confidence
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#D3DBD6]">
              <div
                className="h-full rounded-full bg-[#306D52] transition-all duration-300"
                style={{ width: `${Math.round(prediction.confidence * 100)}%` }}
              />
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#132A24]">
              {prediction.reasoning}
            </p>
          </div>
        )}

        {/* Active Material Summary */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${streamBadge.className}`}
            >
              {activeMeta.stream === 'CBAM_SCRAP_METAL' ? (
                <Scale className="h-3 w-3" />
              ) : activeMeta.stream === 'NON_RECYCLABLE_RESIDUAL' ? (
                <ShieldAlert className="h-3 w-3" />
              ) : (
                <Recycle className="h-3 w-3" />
              )}
              {streamBadge.label}
            </span>
            <h2 className="mt-1.5 text-lg font-extrabold text-[#193B33]">
              {activeMeta.label}
            </h2>
          </div>

          <button
            type="button"
            onClick={() => {
              setShowDisambiguation(true);
              setDisambiguationUsed(true);
            }}
            className="rounded-lg border border-[#D3DBD6] bg-[#F4F7F5] px-2.5 py-1.5 text-[11px] font-semibold text-[#193B33] transition hover:border-[#306D52]"
          >
            Ceramic / Melamine Check
          </button>
        </div>

        <p className="rounded-xl bg-[#F4F7F5] px-3.5 py-2.5 text-xs leading-relaxed text-[#5C6B65]">
          <strong className="text-[#193B33]">Prep &amp; Routing:</strong>{' '}
          {activeMeta.guidance}
        </p>

        {/* Manual 11-Class Selector / Human Correction */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="material-class-select"
              className="text-xs font-bold uppercase tracking-wider text-[#5C6B65]"
            >
              Verified Material Class (11-Class Taxonomy)
            </label>
            {isHumanCorrection && (
              <span className="rounded-full bg-[#AEEDCB] px-2 py-0.5 text-[10px] font-bold text-[#193B33]">
                Human Correction Logged
              </span>
            )}
          </div>
          <select
            id="material-class-select"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as MaterialClassId)}
            className="w-full rounded-xl border border-[#D3DBD6] bg-white px-3 py-2.5 text-sm font-semibold text-[#193B33] focus:border-[#306D52] focus:outline-none"
          >
            {ALL_CLASS_IDS.map((id) => (
              <option key={id} value={id}>
                {getMaterialMeta(id).label}
              </option>
            ))}
          </select>
        </div>

        {/* Zone & Weight Row */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="zone-select"
              className="text-xs font-bold uppercase tracking-wider text-[#5C6B65]"
            >
              Pilot Zone (Zero PII)
            </label>
            <select
              id="zone-select"
              value={zoneCode}
              onChange={(e) => setZoneCode(e.target.value)}
              className="w-full rounded-xl border border-[#D3DBD6] bg-white px-3 py-2.5 text-sm font-semibold text-[#193B33] focus:border-[#306D52] focus:outline-none"
            >
              {ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>

          {activeMeta.dispatchable ? (
            <div className="space-y-1.5">
              <label
                htmlFor="weight-input"
                className="text-xs font-bold uppercase tracking-wider text-[#5C6B65]"
              >
                Est. Weight (kg) — Price Negotiated On-Site
              </label>
              <input
                id="weight-input"
                type="number"
                step="0.1"
                min="0"
                placeholder="e.g., 5.0"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-xl border border-[#D3DBD6] bg-white px-3 py-2.5 text-sm font-semibold text-[#193B33] focus:border-[#306D52] focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex items-center rounded-xl border border-[#D3DBD6] bg-[#F4F7F5] px-3 py-2.5 text-xs font-medium text-[#5C6B65]">
              Audit-only item — excluded from roaming collector dispatch.
            </div>
          )}
        </div>

        {/* Post-Styrofoam Transition Tags */}
        {activeMeta.stream === 'DOMESTIC_PLASTIC_PACKAGING' && (
          <div className="space-y-3 rounded-xl border border-[#E6ECE8] bg-[#F4F7F5]/60 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#306D52]">
              Optional Post-Styrofoam Transition Tags
            </p>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#193B33]">
                Packaging Surcharge
              </span>
              <div className="flex flex-wrap gap-2">
                {SURCHARGE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setSurcharge((cur) => (cur === opt.id ? null : opt.id))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      surcharge === opt.id
                        ? 'bg-[#193B33] text-[#AEEDCB]'
                        : 'bg-white text-[#5C6B65] ring-1 ring-[#D3DBD6] hover:text-[#193B33]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#193B33]">
                Thermal / Leak Integrity
              </span>
              <div className="flex flex-wrap gap-2">
                {THERMAL_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setThermal((cur) => (cur === opt.id ? null : opt.id))
                    }
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      thermal === opt.id
                        ? 'bg-[#193B33] text-[#AEEDCB]'
                        : 'bg-white text-[#5C6B65] ring-1 ring-[#D3DBD6] hover:text-[#193B33]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Save Action */}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveScan()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#306D52] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#193B33] disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Verified Scan...
            </>
          ) : activeMeta.dispatchable ? (
            'List for Nearby Collectors & Save Label'
          ) : (
            'Log Transition Audit & Save Label'
          )}
        </button>

        {saveBanner && (
          <div className="flex items-start gap-2 rounded-xl border border-[#306D52]/30 bg-[#AEEDCB]/30 p-3 text-xs font-semibold text-[#193B33]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#306D52]" />
            <span>{saveBanner}</span>
          </div>
        )}
      </section>

      {/* Phase 2 Custom AI Dataset Flywheel Card */}
      <DatasetFlywheelCard
        enabled={datasetEnabled}
        onToggle={setDatasetEnabled}
        refreshSignal={flywheelRefresh}
        lastCaptureNote={lastDatasetNote}
      />

      {/* Ceramic / Melamine 2-Second Disambiguation Modal */}
      {showDisambiguation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#D3DBD6] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#306D52]">
                  2-Second Physical Check
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#193B33]">
                  Ceramic, Melamine, or Plastic?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDisambiguation(false)}
                className="rounded-lg p-1 text-[#5C6B65] hover:bg-[#F4F7F5]"
                aria-label="Close check"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#5C6B65]">
              Glossy white or colored bowls look identical on a phone camera. Tap it lightly or check the bottom stamp (#2/#5 vs. #7 Melamine / Ceramic):
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedClass('BROKEN_MELAMINE_THERMOSET');
                  setShowDisambiguation(false);
                }}
                className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-left transition hover:bg-rose-100"
              >
                <p className="text-xs font-bold text-rose-900">
                  Cracked / Broken Rigid Ceramic or Melamine
                </p>
                <p className="mt-0.5 text-[11px] text-rose-700">
                  Blocks collector dispatch so recyclers never waste a trip.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedClass('REUSABLE_CONTAINER');
                  setShowDisambiguation(false);
                }}
                className="w-full rounded-xl border border-[#D3DBD6] bg-[#F4F7F5] px-4 py-3 text-left transition hover:border-[#306D52]"
              >
                <p className="text-xs font-bold text-[#193B33]">
                  Intact Reusable Dish (Ceramic, Glass, Steel, or Melamine)
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C6B65]">
                  Counts as positive reusable adoption against Styrofoam.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedClass('RIGID_PP_PET');
                  setShowDisambiguation(false);
                }}
                className="w-full rounded-xl border border-[#306D52]/40 bg-[#AEEDCB]/30 px-4 py-3 text-left transition hover:bg-[#AEEDCB]/50"
              >
                <p className="text-xs font-bold text-[#193B33]">
                  Flexible / Squeezable Plastic Tub (#2 HDPE or #5 PP)
                </p>
                <p className="mt-0.5 text-[11px] text-[#306D52]">
                  Recyclable plastic—rinse oil and list for nearby collectors.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
