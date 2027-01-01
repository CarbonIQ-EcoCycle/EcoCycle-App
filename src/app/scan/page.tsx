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
  Car,
  QrCode,
  Wrench,
} from 'lucide-react';
import {
  AUTO_CLASSES,
  HOUSEHOLD_CLASSES,
  MATERIALS,
  needsHazardCheck,
  needsMelamineCheck,
  type IdentifierType,
  type MaterialClassId,
  type ScanMode,
} from '@/lib/taxonomy';
import {
  createTrainingThumbnail,
  queueAndUploadTrainingSample,
} from '@/lib/datasetCollector';
import { saveWasteScanEvent } from '@/lib/scanBridge';
import DatasetFlywheelCard from '@/components/DatasetFlywheelCard';
import GraStampQrGate from '@/components/GraStampQrGate';
import FieldAuditAddons from '@/components/FieldAuditAddons';
import { lookupGhanaSku, type AccessoryContaminant } from '@/lib/ghanaSkuRegistry';

interface MaterialMeta {
  label: string;
  stream: string;
  dispatchable: boolean;
  guidance: string;
}

const HOUSEHOLD_ZONES = [
  { id: 'UG_LEGON', label: 'UG Legon Campus' },
  { id: 'MADINA', label: 'Madina' },
  { id: 'EAST_LEGON', label: 'East Legon' },
  { id: 'OSU', label: 'Osu' },
  { id: 'OLD_FADAMA_CORRIDOR', label: 'Old Fadama / Briquette Hub' },
  { id: 'OSU_NIGHT_GRILL', label: 'Osu / Night Grill Strip' },
  { id: 'ACCRA_CENTRAL', label: 'Accra Central' },
];

const AUTO_ZONES = [
  { id: 'ABOSSEY_OKAI', label: 'Abossey Okai (Auto Hub)' },
  { id: 'SUAME_MAGAZINE', label: 'Suame Magazine (Kumasi)' },
  { id: 'SPINTEX_FLEET', label: 'Spintex / Accra Fleet Corridor' },
  { id: 'TEMA_INDUSTRIAL', label: 'Tema Industrial / Port' },
  { id: 'MADINA', label: 'Madina Fitting & Garages' },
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

const IDENTIFIER_TYPE_LABELS: Record<IdentifierType, string> = {
  EU_BATTERY_QR: 'EU Battery Passport QR',
  DOT_TYRE_CODE: 'DOT / TIN Sidewall Code',
  OEM_DATAMATRIX: 'OEM 2D DataMatrix / Part ID',
  VIN_BARCODE: '17-Char Vehicle VIN',
  GS1_603_EAN13: 'GS1 Ghana 603 EAN-13 Barcode',
  VISUAL_ONLY: 'Visual / Unmarked Part',
};

function getMaterialMeta(id: MaterialClassId): MaterialMeta {
  const spec = MATERIALS[id];
  if (spec) {
    return {
      label: spec.displayName,
      stream: spec.stream,
      dispatchable: spec.dispatchable,
      guidance: spec.prepGuidance,
    };
  }
  return {
    label: id.replaceAll('_', ' '),
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    guidance: 'Log material details accurately for recycling and transition audits.',
  };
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
  switch (stream) {
    case 'CBAM_SCRAP_METAL':
      return {
        label: 'EU CBAM Scrap Metal',
        className: 'bg-[#1D4ED8] text-white',
      };
    case 'ORGANIC_BSF':
      return {
        label: 'Organic BSF / Briquette',
        className: 'bg-amber-100 text-amber-900 border border-amber-300',
      };
    case 'AUTO_BATTERY_HAZMAT':
      return {
        label: 'EPA Hazmat / Battery',
        className: 'bg-amber-100 text-amber-900',
      };
    case 'AUTO_TYRE_RUBBER':
      return {
        label: 'End-of-Life Tyre',
        className: 'bg-stone-900 text-stone-100',
      };
    case 'AUTO_POLYMER_SCRAP':
      return {
        label: 'Auto Polymer Regrind',
        className: 'bg-stone-200 text-stone-900',
      };
    case 'NON_RECYCLABLE_RESIDUAL':
      return {
        label: 'Blocked Residual',
        className: 'bg-red-100 text-red-900',
      };
    default:
      return {
        label: 'Domestic Packaging',
        className: 'bg-[#F59E0B]/50 text-[#111317]',
      };
  }
}

async function detectLocalBarcode(
  file: File
): Promise<{ rawValue: string; format: string } | null> {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    BarcodeDetector?: new (opts?: { formats?: string[] }) => {
      detect: (
        source: ImageBitmapSource
      ) => Promise<Array<{ rawValue?: string; format?: string }>>;
    };
  };
  if (typeof win.BarcodeDetector !== 'function') return null;

  const objectUrl = URL.createObjectURL(file);
  try {
    const detector = new win.BarcodeDetector({
      formats: ['qr_code', 'data_matrix', 'code_128', 'code_39', 'ean_13'],
    });
    const img = new Image();
    img.src = objectUrl;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Image load failed'));
    });
    const hits = await detector.detect(img);
    const hit = hits.find(
      (h) => typeof h.rawValue === 'string' && h.rawValue.trim().length > 0
    );
    if (!hit?.rawValue) return null;
    return { rawValue: hit.rawValue.trim(), format: hit.format || 'unknown' };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface VisionPrediction {
  predictedClass: MaterialClassId;
  confidence: number;
  modelUsed: string;
  isGlossyOrAmbiguousBowl: boolean;
  reasoning: string;
  assetIdentifier?: string | null;
  identifierType?: IdentifierType;
  alloyOrGrade?: string | null;
  hazardFlag?: boolean;
  assetMetadata?: Record<string, unknown>;
}

export default function ScanPage() {
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [scanMode, setScanMode] = useState<ScanMode>('household');

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailBase64, setThumbnailBase64] = useState<string | null>(null);

  const [classifying, setClassifying] = useState(false);
  const [visionError, setVisionError] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<VisionPrediction | null>(null);

  const [selectedClass, setSelectedClass] = useState<MaterialClassId>('RIGID_PP_PET');
  const [showDisambiguation, setShowDisambiguation] = useState(false);
  const [showHazardModal, setShowHazardModal] = useState(false);
  const [disambiguationUsed, setDisambiguationUsed] = useState(false);

  const [zoneCode, setZoneCode] = useState('UG_LEGON');
  const [weightKg, setWeightKg] = useState('');
  const [surcharge, setSurcharge] = useState<string | null>(null);
  const [thermal, setThermal] = useState<string | null>(null);
  const [ean13Barcode, setEan13Barcode] = useState('');
  const [capSeparated, setCapSeparated] = useState(false);
  const [accessories, setAccessories] = useState<AccessoryContaminant[]>([]);
  const [commercialKiosk, setCommercialKiosk] = useState(false);

  // Automotive / Garage & Fleet session state
  const [vehicleVin, setVehicleVin] = useState('');
  const [assetIdentifier, setAssetIdentifier] = useState('');
  const [identifierType, setIdentifierType] = useState<IdentifierType>('VISUAL_ONLY');
  const [alloyOrGrade, setAlloyOrGrade] = useState('');
  const [hazardFlag, setHazardFlag] = useState(false);
  const [localBarcodeNote, setLocalBarcodeNote] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveBanner, setSaveBanner] = useState<string | null>(null);

  const [datasetEnabled, setDatasetEnabled] = useState(true);
  const [flywheelRefresh, setFlywheelRefresh] = useState(0);
  const [lastDatasetNote, setLastDatasetNote] = useState<string | null>(null);

  const activeClassList = scanMode === 'auto' ? AUTO_CLASSES : HOUSEHOLD_CLASSES;
  const activeZones = scanMode === 'auto' ? AUTO_ZONES : HOUSEHOLD_ZONES;
  const activeMeta = getMaterialMeta(selectedClass);
  const streamBadge = streamBadgeStyle(activeMeta.stream);
  const isHumanCorrection =
    prediction !== null && prediction.predictedClass !== selectedClass;

  function switchScanMode(nextMode: ScanMode) {
    if (nextMode === scanMode) return;
    setScanMode(nextMode);
    setPrediction(null);
    setVisionError(null);
    setSaveBanner(null);
    setLocalBarcodeNote(null);
    setShowDisambiguation(false);
    setShowHazardModal(false);

    if (nextMode === 'auto') {
      setSelectedClass('AUTO_TYRE_CAR_FLEET');
      setZoneCode('ABOSSEY_OKAI');
    } else {
      setSelectedClass('RIGID_PP_PET');
      setZoneCode('UG_LEGON');
      setHazardFlag(false);
      setAssetIdentifier('');
      setAlloyOrGrade('');
      setIdentifierType('VISUAL_ONLY');
    }
  }

  async function handleImagePicked(file: File) {
    setVisionError(null);
    setSaveBanner(null);
    setPrediction(null);
    setDisambiguationUsed(false);
    setLocalBarcodeNote(null);

    try {
      let decodedCode: string | null = assetIdentifier.trim() || null;

      const localHit = await detectLocalBarcode(file);
      if (scanMode === 'household' && localHit) {
        const sku = lookupGhanaSku(localHit.rawValue);
        if (sku.isGs1Ghana) {
          setEan13Barcode(sku.clean);
          setSelectedClass('RIGID_PP_PET');
          setLocalBarcodeNote(
            sku.record
              ? `O(1) GS1 603 Match: ${sku.record.brandName} (${sku.record.oldFadamaGrade}) - Vision API skipped!`
              : `GS1 Ghana 603 barcode read offline: ${sku.clean}`
          );
          if (sku.record) {
            setWeightKg(String(sku.record.estDryWeightKg));
            const thumbFast = await createTrainingThumbnail(file, 512, 0.8);
            setPreviewUrl(thumbFast);
            setThumbnailBase64(thumbFast);
            setPrediction({
              predictedClass: 'RIGID_PP_PET',
              confidence: 0.99,
              modelUsed: 'Offline GS1-603 Registry O(1)',
              isGlossyOrAmbiguousBowl: false,
              reasoning: sku.record.prepInstruction,
            });
            return;
          }
        }
      }
      if (scanMode === 'auto') {
        if (localHit) {
          decodedCode = localHit.rawValue;
          setAssetIdentifier(localHit.rawValue);
          setLocalBarcodeNote(
            `Offline code read (${localHit.format}): ${localHit.rawValue}`
          );
          if (/^[A-HJ-NPR-Z0-9]{17}$/i.test(localHit.rawValue)) {
            setVehicleVin(localHit.rawValue.toUpperCase());
            setIdentifierType('VIN_BARCODE');
          } else if (localHit.format === 'qr_code') {
            setIdentifierType('EU_BATTERY_QR');
          } else if (localHit.format === 'data_matrix') {
            setIdentifierType('OEM_DATAMATRIX');
          }
        }
      }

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
          mode: scanMode,
          scannedCode: decodedCode,
          vehicleVin: scanMode === 'auto' ? vehicleVin.trim() || null : null,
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
        modelUsed:
          typeof payload.modelUsed === 'string' ? payload.modelUsed : 'Gemini Vision',
        isGlossyOrAmbiguousBowl: ambiguous,
        reasoning:
          typeof payload.reasoning === 'string'
            ? payload.reasoning
            : 'Classified via Gemini Vision.',
        assetIdentifier:
          typeof payload.assetIdentifier === 'string' ? payload.assetIdentifier : null,
        identifierType: payload.identifierType as IdentifierType | undefined,
        alloyOrGrade:
          typeof payload.alloyOrGrade === 'string' ? payload.alloyOrGrade : null,
        hazardFlag: Boolean(payload.hazardFlag),
        assetMetadata:
          payload.assetMetadata && typeof payload.assetMetadata === 'object'
            ? (payload.assetMetadata as Record<string, unknown>)
            : undefined,
      };

      setPrediction(nextPrediction);
      setSelectedClass(predClass);

      if (scanMode === 'auto') {
        if (nextPrediction.assetIdentifier) {
          setAssetIdentifier(nextPrediction.assetIdentifier);
        }
        if (nextPrediction.identifierType) {
          setIdentifierType(nextPrediction.identifierType);
        }
        if (nextPrediction.alloyOrGrade) {
          setAlloyOrGrade(nextPrediction.alloyOrGrade);
        }
        const flagged = Boolean(nextPrediction.hazardFlag);
        setHazardFlag(flagged);

        if (needsHazardCheck(predClass, flagged) || Boolean(payload.needsHazardCheck)) {
          setShowHazardModal(true);
          setDisambiguationUsed(true);
        }
      } else {
        if (ambiguous || needsMelamineCheck(predClass, conf)) {
          setShowDisambiguation(true);
          setDisambiguationUsed(true);
        }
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
    setEan13Barcode('');
    setCapSeparated(false);
    setAccessories([]);
    setCommercialKiosk(false);
    setDisambiguationUsed(false);
    setLocalBarcodeNote(null);
    setAssetIdentifier('');
    setAlloyOrGrade('');
    setHazardFlag(false);
    setIdentifierType('VISUAL_ONLY');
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
        ean13Barcode: scanMode === 'household' ? ean13Barcode.trim() || null : null,
        capSeparated: scanMode === 'household' ? capSeparated : false,
        accessoryContaminants: scanMode === 'household' ? accessories : [],
        commercialKioskTag: commercialKiosk,
        ...(scanMode === 'auto'
          ? {
              vehicleVin: vehicleVin.trim().toUpperCase() || null,
              assetIdentifier: assetIdentifier.trim() || null,
              identifierType,
              hazardFlag,
              alloyOrGrade: alloyOrGrade.trim() || null,
              assetMetadata: {
                ...(prediction?.assetMetadata ?? {}),
                scanMode: 'auto',
              },
            }
          : {}),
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

      const hazardTag = scanMode === 'auto' && hazardFlag ? ' • HAZMAT FLAGGED' : '';

      setSaveBanner(
        `${activeMeta.label} recorded (${syncLabel}${hazardTag}${datasetMsg}).`
      );
      setWeightKg('');
      setSurcharge(null);
      setThermal(null);
      if (scanMode === 'auto') {
        setAssetIdentifier('');
        setAlloyOrGrade('');
        setHazardFlag(false);
        setIdentifierType('VISUAL_ONLY');
      }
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

      {/* Header Banner + Mode Switcher */}
      <section className="rounded-3xl bg-[#111317] p-5 text-white shadow-md sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#F59E0B]">
              {scanMode === 'auto'
                ? '01 • Garage & Fleet Dismantling Scanner'
                : '01 • AI Material Scanner'}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
              {scanMode === 'auto' ? 'Scan Tyres, Batteries & Auto Metal' : 'Snap, Verify & Log'}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-white/80 sm:text-sm">
              {scanMode === 'auto'
                ? 'VIN-linked dismantling logs with DOT tyre OCR, 2027 EU Battery QR reads, EPA ULAB safety checks, and pure CBAM metal sorting.'
                : '17-class plastic, leaf, briquette, post-Styrofoam & CBAM metal sorting with ceramic/melamine checks and automatic Phase 2 dataset collection.'}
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

        {/* Household vs. Garage & Fleet Toggle */}
        <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl bg-[#181B22] p-1">
          <button
            type="button"
            onClick={() => switchScanMode('household')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
              scanMode === 'household'
                ? 'bg-[#F59E0B] text-[#111317] shadow-xs'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <Recycle className="h-3.5 w-3.5" />
            Household &amp; Campus
          </button>
          <button
            type="button"
            onClick={() => switchScanMode('auto')}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2 text-xs font-bold transition ${
              scanMode === 'auto'
                ? 'bg-[#F59E0B] text-[#111317] shadow-xs'
                : 'text-white/75 hover:text-white'
            }`}
          >
            <Car className="h-3.5 w-3.5" />
            Garage &amp; Fleet
          </button>
        </div>
      </section>

      {/* Active VIN Dismantling Ticket (Garage & Fleet Mode Only) */}
      {scanMode === 'auto' && (
        <section className="rounded-2xl border border-[#D97706]/30 bg-[#F7F6F2] p-4 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="vehicle-vin-input"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#111317]"
            >
              <Wrench className="h-3.5 w-3.5 text-[#D97706]" />
              Active Vehicle VIN / Fleet Ticket (Optional)
            </label>
            {vehicleVin && (
              <button
                type="button"
                onClick={() => setVehicleVin('')}
                className="text-[11px] font-semibold text-[#57534E] underline hover:text-[#111317]"
              >
                Clear VIN
              </button>
            )}
          </div>
          <input name="vehicle-vin-input"
            id="vehicle-vin-input"
            type="text"
            maxLength={24}
            placeholder="e.g., JTDBR32E830012345 or Fleet ID GR-4021-22"
            value={vehicleVin}
            onChange={(e) => setVehicleVin(e.target.value.toUpperCase())}
            className="mt-2 w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 font-mono text-sm font-semibold text-[#111317] uppercase focus:border-[#D97706] focus:outline-none"
          />
          <p className="mt-1.5 text-[11px] text-[#57534E]">
            Stays pinned across multiple scans (4 tyres, 1 battery, rims, rotors) so every part links to the same dismantling job while auto-sorting into separate collector streams.
          </p>
        </section>
      )}

      {/* Camera & Upload Viewfinder Card */}
      <section className="rounded-2xl border border-[#D6D3CD] bg-white p-4 shadow-sm sm:p-5">
        <input id="eco-page-input" name="eco-page-input" aria-label={"Upload file"}
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />
        <input id="eco-page-input-1" name="eco-page-input-1" aria-label={"Upload file"}
          ref={uploadInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <div className="relative overflow-hidden rounded-2xl border-2 border-dashed border-[#D6D3CD] bg-[#F7F6F2]">
          {previewUrl ? (
            <div className="relative aspect-[4/3] w-full bg-[#181B22]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={previewUrl}
                alt="Scanned material preview"
                className="h-full w-full object-contain"
              />
              {classifying && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#111317]/75 text-white backdrop-blur-xs">
                  <Loader2 className="h-8 w-8 animate-spin text-[#F59E0B]" />
                  <p className="text-sm font-bold">
                    {scanMode === 'auto'
                      ? 'Reading automotive part & codes...'
                      : 'Analyzing material class...'}
                  </p>
                  <p className="text-[11px] text-white/80">
                    {scanMode === 'auto'
                      ? 'Checking DOT sidewall, Battery QR, alloy grade & hazmat'
                      : 'Checking plastics, ceramic/melamine & scrap metals'}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#111317] text-[#F59E0B] shadow-sm">
                {scanMode === 'auto' ? (
                  <Car className="h-7 w-7" />
                ) : (
                  <Camera className="h-7 w-7" />
                )}
              </div>
              <p className="mt-3 text-sm font-bold text-[#111317]">
                {scanMode === 'auto'
                  ? 'Snap a tyre sidewall, battery label/QR, or scrap part'
                  : 'Capture or upload an item photo'}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[#57534E]">
                {scanMode === 'auto'
                  ? 'Reads QR, 2D DataMatrix & VIN barcodes offline at full resolution, then runs DOT/alloy vision OCR.'
                  : 'Works on phone cameras and laptops. Photos are auto-resized to 512px for fast mobile data and Phase 2 training.'}
              </p>
            </div>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={classifying}
            onClick={() => cameraInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111317] px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#D97706] disabled:opacity-60"
          >
            <Camera className="h-4 w-4 text-[#F59E0B]" />
            Take Photo
          </button>

          <button
            type="button"
            disabled={classifying}
            onClick={() => uploadInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] px-4 py-3 text-sm font-bold text-[#111317] transition hover:border-[#D97706] hover:bg-[#F59E0B]/25 disabled:opacity-60"
          >
            <Upload className="h-4 w-4 text-[#D97706]" />
            Upload Photo
          </button>
        </div>

        {localBarcodeNote && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#F59E0B]/25 p-3 text-xs font-semibold text-[#111317]">
            <QrCode className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
            <span className="break-all">{localBarcodeNote}</span>
          </div>
        )}

        {visionError && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{visionError}</span>
          </div>
        )}
      </section>

      {/* AI Result + Classification & Verification Card */}
      <section className="space-y-4 rounded-2xl border border-[#D6D3CD] bg-white p-4 shadow-sm sm:p-5">
        {prediction && (
          <div className="rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706]">
                <Sparkles className="h-3.5 w-3.5" />
                AI Result ({prediction.modelUsed})
              </span>
              <span className="text-xs font-extrabold text-[#111317]">
                {Math.round(prediction.confidence * 100)}% confidence
              </span>
            </div>

            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#D6D3CD]">
              <div
                className="h-full rounded-full bg-[#D97706] transition-all duration-300"
                style={{ width: `${Math.round(prediction.confidence * 100)}%` }}
              />
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#181B22]">
              {prediction.reasoning}
            </p>
          </div>
        )}

        {/* Active Material Summary */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${streamBadge.className}`}
              >
                {activeMeta.stream === 'CBAM_SCRAP_METAL' ? (
                  <Scale className="h-3 w-3" />
                ) : activeMeta.stream === 'NON_RECYCLABLE_RESIDUAL' ||
                  activeMeta.stream === 'AUTO_BATTERY_HAZMAT' ? (
                  <ShieldAlert className="h-3 w-3" />
                ) : (
                  <Recycle className="h-3 w-3" />
                )}
                {streamBadge.label}
              </span>
              {scanMode === 'auto' && hazardFlag && (
                <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <AlertTriangle className="h-3 w-3" />
                  HAZMAT FLAGGED
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-lg font-extrabold text-[#111317]">
              {activeMeta.label}
            </h2>
          </div>

          {scanMode === 'auto' ? (
            <button
              type="button"
              onClick={() => {
                setShowHazardModal(true);
                setDisambiguationUsed(true);
              }}
              className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900 transition hover:bg-amber-100"
            >
              Battery / Hazmat Check
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setShowDisambiguation(true);
                setDisambiguationUsed(true);
              }}
              className="rounded-lg border border-[#D6D3CD] bg-[#F7F6F2] px-2.5 py-1.5 text-[11px] font-semibold text-[#111317] transition hover:border-[#D97706]"
            >
              Ceramic / Melamine Check
            </button>
          )}
        </div>

        <p className="rounded-xl bg-[#F7F6F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#57534E]">
          <strong className="text-[#111317]">Prep &amp; Routing:</strong>{' '}
          {activeMeta.guidance}
        </p>

        {/* Manual Taxonomy Selector / Human Correction */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label
              htmlFor="material-class-select"
              className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
            >
              {scanMode === 'auto'
                ? 'Verified Automotive Component Class'
                : 'Verified Material Class (17-Class Taxonomy)'}
            </label>
            {isHumanCorrection && (
              <span className="rounded-full bg-[#F59E0B] px-2 py-0.5 text-[10px] font-bold text-[#111317]">
                Human Correction Logged
              </span>
            )}
          </div>
          <select name="material-class-select"
            id="material-class-select"
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value as MaterialClassId)}
            className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-sm font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
          >
            {activeClassList.map((id) => (
              <option key={id} value={id}>
                {getMaterialMeta(id).label}
              </option>
            ))}
          </select>
        </div>

        {/* Automotive Identifier, Grade & Safety Panel */}
        {scanMode === 'auto' && (
          <div className="space-y-3 rounded-xl border border-[#D6D3CD] bg-[#F7F6F2]/70 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">
              Component Identifier &amp; Material Grade
            </p>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="asset-id-input"
                  className="text-xs font-semibold text-[#111317]"
                >
                  DOT Code / Battery QR / OEM Part ID
                </label>
                <input name="asset-id-input"
                  id="asset-id-input"
                  type="text"
                  placeholder="e.g., DOT 1U7L 3421 or QR URI"
                  value={assetIdentifier}
                  onChange={(e) => setAssetIdentifier(e.target.value)}
                  className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="id-type-select"
                  className="text-xs font-semibold text-[#111317]"
                >
                  Identifier Type
                </label>
                <select name="id-type-select"
                  id="id-type-select"
                  value={identifierType}
                  onChange={(e) => setIdentifierType(e.target.value as IdentifierType)}
                  className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
                >
                  {(Object.keys(IDENTIFIER_TYPE_LABELS) as IdentifierType[]).map(
                    (typeKey) => (
                      <option key={typeKey} value={typeKey}>
                        {IDENTIFIER_TYPE_LABELS[typeKey]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="alloy-grade-input"
                  className="text-xs font-semibold text-[#111317]"
                >
                  Alloy / Chemistry / Polymer Grade
                </label>
                <input name="alloy-grade-input"
                  id="alloy-grade-input"
                  type="text"
                  placeholder="e.g., ULAB_12V, AL_CAST, FE_LOW_CU, PP-EPDM"
                  value={alloyOrGrade}
                  onChange={(e) => setAlloyOrGrade(e.target.value)}
                  className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2 font-mono text-xs font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
                />
              </div>

              <div className="flex items-end">
                <label className="flex w-full cursor-pointer items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
                  <input id="eco-page-input-2" name="eco-page-input-2"
                    type="checkbox"
                    checked={hazardFlag}
                    onChange={(e) => setHazardFlag(e.target.checked)}
                    className="h-4 w-4 accent-rose-600"
                  />
                  Cracked / Leaking / Thermal Hazmat
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Zone & Weight Row */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label
              htmlFor="zone-select"
              className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
            >
              {scanMode === 'auto' ? 'Garage / Fleet Hub Zone' : 'Pilot Zone (Zero PII)'}
            </label>
            <select name="zone-select"
              id="zone-select"
              value={zoneCode}
              onChange={(e) => setZoneCode(e.target.value)}
              className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-sm font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
            >
              {activeZones.map((z) => (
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
                className="text-xs font-bold uppercase tracking-wider text-[#57534E]"
              >
                Est. Weight (kg) — Price Negotiated On-Site
              </label>
              <input name="weight-input"
                id="weight-input"
                type="number"
                step="0.1"
                min="0"
                placeholder={scanMode === 'auto' ? 'e.g., 14.5' : 'e.g., 5.0'}
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full rounded-xl border border-[#D6D3CD] bg-white px-3 py-2.5 text-sm font-semibold text-[#111317] focus:border-[#D97706] focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex items-center rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] px-3 py-2.5 text-xs font-medium text-[#57534E]">
              Audit-only item — excluded from roaming collector dispatch.
            </div>
          )}
        </div>

        {/* Post-Styrofoam Transition Tags (Household Packaging Only) */}
        {scanMode === 'household' &&
          activeMeta.stream === 'DOMESTIC_PLASTIC_PACKAGING' && (
            <div className="space-y-3 rounded-xl border border-[#E7E5E0] bg-[#F7F6F2]/60 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#D97706]">
                Optional Post-Styrofoam Transition Tags
              </p>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#111317]">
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
                          ? 'bg-[#111317] text-[#F59E0B]'
                          : 'bg-white text-[#57534E] ring-1 ring-[#D6D3CD] hover:text-[#111317]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#111317]">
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
                          ? 'bg-[#111317] text-[#F59E0B]'
                          : 'bg-white text-[#57534E] ring-1 ring-[#D6D3CD] hover:text-[#111317]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

        {scanMode === 'household' && (
          <FieldAuditAddons
            materialClass={selectedClass}
            ean13Barcode={ean13Barcode}
            onEan13Change={setEan13Barcode}
            capSeparated={capSeparated}
            onCapSeparatedChange={setCapSeparated}
            accessories={accessories}
            onToggleAccessory={(id) =>
              setAccessories((prev) =>
                prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
              )
            }
            commercialKiosk={commercialKiosk}
            onCommercialKioskChange={setCommercialKiosk}
            onSelectPetPreset={(kg) => {
              setSelectedClass('RIGID_PP_PET');
              setWeightKg(kg);
            }}
          />
        )}

        {/* Save Action */}
        <button
          type="button"
          disabled={saving}
          onClick={() => void handleSaveScan()}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#111317] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#27272A] disabled:opacity-60"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving Verified Scan...
            </>
          ) : scanMode === 'auto' ? (
            hazardFlag ? (
              'Log Hazmat Part for EPA-Licensed Pickup'
            ) : (
              'Log Automotive Part & Queue Stream Batch'
            )
          ) : activeMeta.dispatchable ? (
            'List for Nearby Collectors & Save Label'
          ) : (
            'Log Transition Audit & Save Label'
          )}
        </button>

        {saveBanner && (
          <div className="flex items-start gap-2 rounded-xl border border-[#D97706]/30 bg-[#F59E0B]/30 p-3 text-xs font-semibold text-[#111317]">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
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

      {/* Ceramic / Melamine 2-Second Disambiguation Modal (Household Mode) */}
      {showDisambiguation && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[#D6D3CD] bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#D97706]">
                  2-Second Physical Check
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#111317]">
                  Ceramic, Melamine, or Plastic?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowDisambiguation(false)}
                className="rounded-lg p-1 text-[#57534E] hover:bg-[#F7F6F2]"
                aria-label="Close check"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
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
                className="w-full rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] px-4 py-3 text-left transition hover:border-[#D97706]"
              >
                <p className="text-xs font-bold text-[#111317]">
                  Intact Reusable Dish (Ceramic, Glass, Steel, or Melamine)
                </p>
                <p className="mt-0.5 text-[11px] text-[#57534E]">
                  Counts as positive reusable adoption against Styrofoam.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSelectedClass('RIGID_PP_PET');
                  setShowDisambiguation(false);
                }}
                className="w-full rounded-xl border border-[#D97706]/40 bg-[#F59E0B]/30 px-4 py-3 text-left transition hover:bg-[#F59E0B]/50"
              >
                <p className="text-xs font-bold text-[#111317]">
                  Flexible / Squeezable Plastic Tub (#2 HDPE or #5 PP)
                </p>
                <p className="mt-0.5 text-[11px] text-[#D97706]">
                  Recyclable plastic — rinse oil and list for nearby collectors.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* EPA ULAB & EV Battery Safety Disambiguation Modal (Garage & Fleet Mode) */}
      {showHazardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-amber-300 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-amber-700">
                  EPA Battery &amp; Hazmat Gate
                </p>
                <h3 className="mt-0.5 text-lg font-extrabold text-[#111317]">
                  Is This Battery Casing Intact?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowHazardModal(false)}
                className="rounded-lg p-1 text-[#57534E] hover:bg-[#F7F6F2]"
                aria-label="Close safety check"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <p className="mt-2 text-xs leading-relaxed text-[#57534E]">
              Never drain battery acid onto soil or open drains. Confirm the casing condition so EcoCycle routes it safely under Ghana EPA ULAB SOPs:
            </p>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setHazardFlag(true);
                  setShowHazardModal(false);
                }}
                className="w-full rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-left transition hover:bg-rose-100"
              >
                <p className="text-xs font-bold text-rose-900">
                  Cracked, Leaking Acid, Corroded, or Swollen Pack
                </p>
                <p className="mt-0.5 text-[11px] text-rose-700">
                  Flags HAZMAT — place in acid-proof containment tray and dispatch licensed hazmat haulers only.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setHazardFlag(false);
                  setShowHazardModal(false);
                }}
                className="w-full rounded-xl border border-[#D97706]/40 bg-[#F59E0B]/30 px-4 py-3 text-left transition hover:bg-[#F59E0B]/50"
              >
                <p className="text-xs font-bold text-[#111317]">
                  Intact Dry Casing (Terminals Ready to Tape)
                </p>
                <p className="mt-0.5 text-[11px] text-[#D97706]">
                  Keep upright, tape terminals, and batch strictly under AUTO_BATTERY_HAZMAT.
                </p>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}