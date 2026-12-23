export type GoldBodCategory = 'CATEGORY_A_ARTISAN' | 'CATEGORY_B_MEDIUM' | 'CATEGORY_C_LARGE';
export type GoldLane = 'GHANA_CLEAN_PRIMARY' | 'RECYCLED_HEIRLOOM_GOLD';
export type ExtractionMethod = 'GRAVITY_BORAX_HG_FREE' | 'CLOSED_RETORT_TRANSITION' | 'UNVERIFIED_AMALGAM';
export type FinenessGrade = 999 | 916.7 | 750 | 585;

export interface CleanGoldLot {
  lotId: string;
  goldBodAssayRef: string;
  mineralsCommLicense: string;
  district: string;
  lane: GoldLane;
  inputPureGoldGrams: number;
  finenessAssay: number;
  extractionMethod: ExtractionMethod;
  traceHgPpm: number;
  forestReserveOverlap: boolean;
  riverBufferClear: boolean;
  sentinelTurbidityClear: boolean;
  independentAuditorId: string;
  independentAuditSigned: boolean;
  heirloomCustomerKycRef?: string;
}

export interface HallmarkedPiece {
  passportId: string;
  lotId: string;
  lane: GoldLane;
  workshopName: string;
  workshopCategory: GoldBodCategory;
  itemName: string;
  grossWeightGrams: number;
  fineness: FinenessGrade;
  pureGoldConsumedGrams: number;
  alloyAddedGrams: number;
  benchFilingsGrams: number;
  districtOrOrigin: string;
  auditorId: string;
  sha256Seal: string;
  mintedAt: string;
}

export interface GateEvaluation {
  iGeo: 0 | 1;
  iHgFree: 0 | 1;
  iMass: 0 | 1;
  iAudit: 0 | 1;
  iCleanGold: 0 | 1;
  remainingPureGrams: number;
  requiredPureGrams: number;
  excessUnprovenancedGrams: number;
  reclamationLevyGhs: number;
  blockReasons: string[];
}

export const FINENESS_OPTIONS: { value: FinenessGrade; label: string; karat: string }[] = [
  { value: 999, label: '24K (999 Fine)', karat: '24K' },
  { value: 916.7, label: '22K (916.7 Ghanaian Traditional)', karat: '22K' },
  { value: 750, label: '18K (750 Export Standard)', karat: '18K' },
  { value: 585, label: '14K (585 Everyday Wear)', karat: '14K' },
];

export const SEED_GOLD_LOTS: CleanGoldLot[] = [
  {
    lotId: 'GB-2026-TKW-0418',
    goldBodAssayRef: 'ASSAY-ACC-99421',
    mineralsCommLicense: 'MC-SSML-WR-0814',
    district: 'Tarkwa-Nsuaem (Western)',
    lane: 'GHANA_CLEAN_PRIMARY',
    inputPureGoldGrams: 50.0,
    finenessAssay: 999.2,
    extractionMethod: 'GRAVITY_BORAX_HG_FREE',
    traceHgPpm: 0.12,
    forestReserveOverlap: false,
    riverBufferClear: true,
    sentinelTurbidityClear: true,
    independentAuditorId: 'IND-AUD-GH-07 (OECD Accredited)',
    independentAuditSigned: true,
  },
  {
    lotId: 'GB-2026-OBU-0192',
    goldBodAssayRef: 'ASSAY-KUM-33108',
    mineralsCommLicense: 'MC-SSML-AS-1120',
    district: 'Obuasi East (Ashanti)',
    lane: 'GHANA_CLEAN_PRIMARY',
    inputPureGoldGrams: 25.0,
    finenessAssay: 998.5,
    extractionMethod: 'UNVERIFIED_AMALGAM',
    traceHgPpm: 14.8,
    forestReserveOverlap: false,
    riverBufferClear: false,
    sentinelTurbidityClear: false,
    independentAuditorId: 'PENDING_REVIEW',
    independentAuditSigned: false,
  },
  {
    lotId: 'HRLM-2026-OSU-0049',
    goldBodAssayRef: 'BENCH-INTAKE-OSU-49',
    mineralsCommLicense: 'CUSTOMER_HEIRLOOM_KYC',
    district: 'Osu / Accra (Family Heirloom Intake)',
    lane: 'RECYCLED_HEIRLOOM_GOLD',
    inputPureGoldGrams: 18.33,
    finenessAssay: 916.7,
    extractionMethod: 'GRAVITY_BORAX_HG_FREE',
    traceHgPpm: 0.0,
    forestReserveOverlap: false,
    riverBufferClear: true,
    sentinelTurbidityClear: true,
    independentAuditorId: 'KYC-WITNESS-OSU-12',
    independentAuditSigned: true,
    heirloomCustomerKycRef: 'GHA-KYC-HASH-8841F',
  },
];

// Indicative policy-model reference (15% Ecological Reclamation Levy on unprovenanced excess)
const INDICATIVE_SPOT_GHS_PER_G = 1350;
const DEFAULT_RECLAMATION_LEVY_RATE = 0.15;

export function calcPureGoldGrams(grossGrams: number, fineness: FinenessGrade): number {
  return Number((Math.max(0, grossGrams) * (fineness / 1000)).toFixed(3));
}

export function evaluateFourGateLock(
  lot: CleanGoldLot,
  usedPureGrams: number,
  benchFilingsGrams: number,
  proposedGrossGrams: number,
  proposedFineness: FinenessGrade
): GateEvaluation {
  const blockReasons: string[] = [];
  const requiredPureGrams = calcPureGoldGrams(proposedGrossGrams, proposedFineness);
  const remainingPureGrams = Number(
    Math.max(0, lot.inputPureGoldGrams - usedPureGrams - benchFilingsGrams).toFixed(3)
  );

  // Gate 1: Geo-legal & Satellite Red-Zone (Heirloom lane uses Customer KYC instead of mine polygon)
  let iGeo: 0 | 1 = 1;
  if (lot.lane === 'GHANA_CLEAN_PRIMARY') {
    if (lot.forestReserveOverlap) {
      iGeo = 0;
      blockReasons.push('Gate 1 FAIL: Concession overlaps protected Forestry Commission reserve.');
    }
    if (!lot.riverBufferClear) {
      iGeo = 0;
      blockReasons.push('Gate 1 FAIL: Violates 100m Pra/Ankobra/Offin/Birim river buffer.');
    }
    if (!lot.sentinelTurbidityClear) {
      iGeo = 0;
      blockReasons.push('Gate 1 FAIL: Sentinel-2 turbidity/canopy alert active on polygon.');
    }
  } else if (!lot.heirloomCustomerKycRef?.trim()) {
    iGeo = 0;
    blockReasons.push('Heirloom KYC FAIL: Missing customer ownership declaration hash.');
  }

  // Gate 2: Mercury-Free Assay
  let iHgFree: 0 | 1 = 1;
  if (lot.lane === 'GHANA_CLEAN_PRIMARY') {
    if (lot.extractionMethod === 'UNVERIFIED_AMALGAM') {
      iHgFree = 0;
      blockReasons.push('Gate 2 FAIL: Open-air mercury amalgamation rejected (Hg-free required).');
    }
    if (lot.traceHgPpm > 1.0) {
      iHgFree = 0;
      blockReasons.push(`Gate 2 FAIL: Trace Hg (${lot.traceHgPpm} ppm) exceeds 1.0 ppm clean limit.`);
    }
  }

  // Gate 3: Strict Bench Gram-for-Gram Mass Balance
  const rawExcess = requiredPureGrams - remainingPureGrams;
  const excessUnprovenancedGrams = rawExcess > 0.001 ? Number(rawExcess.toFixed(3)) : 0;
  let iMass: 0 | 1 = 1;
  if (requiredPureGrams <= 0) {
    iMass = 0;
    blockReasons.push('Gate 3 FAIL: Enter a valid jewellery weight (> 0 g).');
  } else if (excessUnprovenancedGrams > 0) {
    iMass = 0;
    blockReasons.push(
      `Gate 3 MASS-BALANCE BLOCK: Needs ${requiredPureGrams.toFixed(3)} g pure gold, only ${remainingPureGrams.toFixed(3)} g clean balance left (${excessUnprovenancedGrams.toFixed(3)} g unprovenanced).`
    );
  }

  // Gate 4: Independent Auditor Sign-off
  const iAudit: 0 | 1 = lot.independentAuditSigned ? 1 : 0;
  if (!iAudit) {
    blockReasons.push('Gate 4 FAIL: Awaiting independent third-party OECD auditor co-signature.');
  }

  const iCleanGold: 0 | 1 = iGeo && iHgFree && iMass && iAudit ? 1 : 0;
  const levyBaseGrams =
    iGeo === 0 || iHgFree === 0 ? requiredPureGrams : excessUnprovenancedGrams;
  const reclamationLevyGhs = Number(
    (levyBaseGrams * INDICATIVE_SPOT_GHS_PER_G * DEFAULT_RECLAMATION_LEVY_RATE).toFixed(2)
  );

  return {
    iGeo,
    iHgFree,
    iMass,
    iAudit,
    iCleanGold,
    remainingPureGrams,
    requiredPureGrams,
    excessUnprovenancedGrams,
    reclamationLevyGhs,
    blockReasons,
  };
}

export async function generatePassportSeal(payload: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const buf = new TextEncoder().encode(payload);
    const hash = await crypto.subtle.digest('SHA-256', buf);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
      .slice(0, 24)
      .toUpperCase();
  }
  return `GH-SEAL-${Math.random().toString(36).slice(2, 14).toUpperCase()}`;
}