export type AccessoryContaminant =
  | 'CUTLERY_PLASTIC'
  | 'CUTLERY_WRAPPER_FILM'
  | 'SAUCE_TUB_PP'
  | 'PET_BOTTLE';

export interface AccessorySpec {
  id: AccessoryContaminant;
  label: string;
  polymerHint: string;
  breaksBsfOrganic: boolean;
}

export const ACCESSORY_CONTAMINANTS: Record<AccessoryContaminant, AccessorySpec> = {
  CUTLERY_PLASTIC: {
    id: 'CUTLERY_PLASTIC',
    label: 'Plastic Spoon / Fork',
    polymerHint: 'PS/PP single-use cutlery',
    breaksBsfOrganic: true,
  },
  CUTLERY_WRAPPER_FILM: {
    id: 'CUTLERY_WRAPPER_FILM',
    label: 'Cutlery Film Wrapper',
    polymerHint: 'Thin PP/LDPE sleeve (drain-clog risk)',
    breaksBsfOrganic: true,
  },
  SAUCE_TUB_PP: {
    id: 'SAUCE_TUB_PP',
    label: 'Shito / Pepper Sauce Tub',
    polymerHint: 'Food-soiled rigid PP cup + lid',
    breaksBsfOrganic: true,
  },
  PET_BOTTLE: {
    id: 'PET_BOTTLE',
    label: 'Side PET Drink Bottle',
    polymerHint: 'Clear PET body + HDPE cap',
    breaksBsfOrganic: false,
  },
};

export interface GhanaSkuRecord {
  ean13: string;
  brandName: string;
  productName: string;
  producerName: string;
  fdaRegNo?: string;
  primaryMaterial: 'RIGID_PP_PET';
  oldFadamaGrade: 'PET_CLEAR' | 'HDPE_JERRYCAN_COLORED';
  capPolymer: string;
  estDryWeightKg: number;
  prepInstruction: string;
}

export const GHANA_SKU_REGISTRY: Record<string, GhanaSkuRecord> = {
  '6034000165838': {
    ean13: '6034000165838',
    brandName: 'Real Vine',
    productName: 'Real Fruit Juice - Pineapple, Ginger (500ml)',
    producerName: 'RV Sale Direct (GICEL Estates, Accra-North)',
    fdaRegNo: 'FDA/DK 15-216',
    primaryMaterial: 'RIGID_PP_PET',
    oldFadamaGrade: 'PET_CLEAR',
    capPolymer: 'White HDPE/PP screw cap',
    estDryWeightKg: 0.024,
    prepInstruction:
      'Empty, rinse ginger pulp, unscrew white HDPE cap, and peel wrap label for top PET_CLEAR resale grade.',
  },
};

export const MENSDO_FALLBACK_SKU: Omit<GhanaSkuRecord, 'ean13'> = {
  brandName: 'Mensdo',
  productName: 'Mensdo Bissap - Savanna (Square PET)',
  producerName: 'Mensdo (www.mensdo.com)',
  primaryMaterial: 'RIGID_PP_PET',
  oldFadamaGrade: 'PET_CLEAR',
  capPolymer: 'White ribbed HDPE/PP cap + tamper ring',
  estDryWeightKg: 0.028,
  prepInstruction:
    'Rinse hibiscus staining immediately and remove white cap + tamper ring so clear PET regrind stays unstained.',
};

export function validateEan13(code: string): boolean {
  const digits = code.replace(/\D/g, '');
  if (digits.length !== 13) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    sum += Number(digits[i]) * (i % 2 === 0 ? 1 : 3);
  }
  return (10 - (sum % 10)) % 10 === Number(digits[12]);
}

export function lookupGhanaSku(rawCode: string): {
  clean: string;
  validEan13: boolean;
  isGs1Ghana: boolean;
  record: GhanaSkuRecord | null;
} {
  const clean = rawCode.replace(/\D/g, '');
  return {
    clean,
    validEan13: validateEan13(clean),
    isGs1Ghana: clean.startsWith('603') && clean.length === 13,
    record: GHANA_SKU_REGISTRY[clean] ?? null,
  };
}

export function evaluateOrganicContamination(
  materialClass: string,
  accessories: AccessoryContaminant[]
): { isOrganicVessel: boolean; isContaminated: boolean; blockers: AccessoryContaminant[] } {
  const isOrganicVessel =
    materialClass === 'NATURAL_LEAF_LINER' ||
    materialClass === 'UNLINED_AGRI_FIBER' ||
    materialClass === 'COCONUT_HUSK_BRIQUETTE' ||
    materialClass === 'PALM_KERNEL_SHELL' ||
    materialClass === 'PALM_EFB_FIBER' ||
    materialClass === 'RESPONSIBLE_TIMBER_KRAFT';
  const blockers = accessories.filter((a) => ACCESSORY_CONTAMINANTS[a].breaksBsfOrganic);
  return { isOrganicVessel, isContaminated: isOrganicVessel && blockers.length > 0, blockers };
}