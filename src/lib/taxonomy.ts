export type MaterialStream =
  | 'DOMESTIC_PLASTIC_PACKAGING'
  | 'CBAM_SCRAP_METAL'
  | 'E_WASTE'
  | 'ORGANIC_BSF'
  | 'NON_RECYCLABLE_RESIDUAL'
  | 'AUTO_BATTERY_HAZMAT'
  | 'AUTO_TYRE_RUBBER'
  | 'AUTO_POLYMER_SCRAP';

export type ScanMode = 'household' | 'auto';

export type IdentifierType =
  | 'EU_BATTERY_QR'
  | 'DOT_TYRE_CODE'
  | 'OEM_DATAMATRIX'
  | 'VIN_BARCODE'
  | 'GS1_603_EAN13'
  | 'VISUAL_ONLY';

export type MaterialClassId =
  | 'EPS_STYROFOAM'
  | 'RIGID_PP_PET'
  | 'LINED_PAPER_CARTON'
  | 'UNLINED_AGRI_FIBER'
  | 'NATURAL_LEAF_LINER'
  | 'COCONUT_HUSK_BRIQUETTE'
  | 'PALM_KERNEL_SHELL'
  | 'PALM_EFB_FIBER'
  | 'GLASS_BOTTLE_CULLET'
  | 'RESPONSIBLE_TIMBER_KRAFT'
  | 'ALUMINIUM_FOIL_TRAY'
  | 'THIN_LDPE_BAG'
  | 'REUSABLE_CONTAINER'
  | 'BROKEN_MELAMINE_THERMOSET'
  | 'SCRAP_IRON'
  | 'SCRAP_STEEL'
  | 'SCRAP_ALUMINIUM'
  | 'AUTO_BATTERY_ULAB_12V'
  | 'AUTO_BATTERY_LI_EV'
  | 'AUTO_TYRE_CAR_FLEET'
  | 'AUTO_RIM_ALUMINIUM'
  | 'AUTO_ENGINE_BLOCK_METAL'
  | 'AUTO_STEEL_CHASSIS_ROTOR'
  | 'AUTO_BUMPER_POLYMER';

export type SurchargeBucket = 'NONE' | 'LOW' | 'HIGH';
export type ThermalIntegrity = 'INTACT' | 'SOFTENED_OR_LEAKED';
export type BatchStatus = 'OPEN' | 'IN_TRANSIT' | 'VERIFIED' | 'DISCREPANCY_REVIEW';

export interface MaterialSpec {
  id: MaterialClassId;
  displayName: string;
  stream: MaterialStream;
  dispatchable: boolean;
  prepGuidance: string;
  category: 'household' | 'auto' | 'shared';
  requiresHazardCheck?: boolean;
}

export const MATERIALS: Record<MaterialClassId, MaterialSpec> = {
  EPS_STYROFOAM: {
    id: 'EPS_STYROFOAM',
    displayName: 'Styrofoam (EPS)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Not recyclable locally. Keep out of open burn piles.',
    category: 'household',
  },
  RIGID_PP_PET: {
    id: 'RIGID_PP_PET',
    displayName: 'Rigid Plastic (PP / PET)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: true,
    prepGuidance: 'Rinse stew/oil residue before listing so collectors accept it.',
    category: 'household',
  },
  LINED_PAPER_CARTON: {
    id: 'LINED_PAPER_CARTON',
    displayName: 'Plastic/Wax-Lined Paper',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Hidden plastic/wax barrier—do not mix into compost or BSF feed.',
    category: 'household',
  },
  UNLINED_AGRI_FIBER: {
    id: 'UNLINED_AGRI_FIBER',
    displayName: 'Unlined Agri-Fiber (Bagasse/Bamboo)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Compostable only if genuinely unlined and melamine-free.',
    category: 'household',
  },
  NATURAL_LEAF_LINER: {
    id: 'NATURAL_LEAF_LINER',
    displayName: 'Natural Plantain / Waakye Leaf Liner',
    stream: 'ORGANIC_BSF',
    dispatchable: false,
    prepGuidance:
      'Indigenous circular liner (e.g. inside clay asanka). Pull out plastic spoons, wrappers & sauce tubs before BSF composting.',
    category: 'household',
  },
  COCONUT_HUSK_BRIQUETTE: {
    id: 'COCONUT_HUSK_BRIQUETTE',
    displayName: 'Dry Coconut Husk / Shell (Briquette Feed)',
    stream: 'ORGANIC_BSF',
    dispatchable: true,
    prepGuidance:
      'Keep dry and plastic-free; routes to Old Fadama briquette presses & CarbonIQ Edge commercial grill MRV.',
    category: 'household',
  },
  PALM_KERNEL_SHELL: {
    id: 'PALM_KERNEL_SHELL',
    displayName: 'Palm Kernel Shells (PKS — Briquette / Biochar)',
    stream: 'ORGANIC_BSF',
    dispatchable: true,
    prepGuidance:
      'High-density oil-mill shells (~16-19 MJ/kg). Keep free of plastic sachets/cutlery; routes to PKS briquette presses & Edge CH-02 grill MRV.',
    category: 'household',
  },
  PALM_EFB_FIBER: {
    id: 'PALM_EFB_FIBER',
    displayName: 'Palm Empty Fruit Bunches (EFB — Post-EPS Pulp)',
    stream: 'ORGANIC_BSF',
    dispatchable: true,
    prepGuidance:
      'Clean fibrous stalks for molded unlined post-Styrofoam takeaway packs, mushroom substrate, or briquette binder. Strip all plastic contaminants.',
    category: 'household',
  },
  GLASS_BOTTLE_CULLET: {
    id: 'GLASS_BOTTLE_CULLET',
    displayName: 'Glass Bottles & Cullet (Return / Granulate / Fence Safety)',
    stream: 'NON_RECYCLABLE_RESIDUAL',
    dispatchable: true,
    prepGuidance:
      'Keep intact beverage bottles for crate deposit return. Granulate broken glass into terrazzo/paving cullet (wear thick gloves & goggles if reusing shards on cemented walls).',
    category: 'household',
  },
  RESPONSIBLE_TIMBER_KRAFT: {
    id: 'RESPONSIBLE_TIMBER_KRAFT',
    displayName: 'Responsibly Sourced Timber / Kraft Pack (FLEGT-VPA / FSC)',
    stream: 'ORGANIC_BSF',
    dispatchable: true,
    prepGuidance:
      'Legal FLEGT-VPA / FSC kraft bags, paper boxes, or wooden cutlery replacing Olonka/Apapaye rubber & EPS. Bundle clean dry kraft flat or compost unlined soiled paper.',
    category: 'household',
  },
  ALUMINIUM_FOIL_TRAY: {
    id: 'ALUMINIUM_FOIL_TRAY',
    displayName: 'Aluminium Foil Tray',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Wipe food scraps clean and bundle for scrap metal collectors.',
    category: 'household',
  },
  THIN_LDPE_BAG: {
    id: 'THIN_LDPE_BAG',
    displayName: 'Thin Polythene ("Rubber") Bag',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Low scrap value when soiled; avoid serving boiling food inside.',
    category: 'household',
  },
  REUSABLE_CONTAINER: {
    id: 'REUSABLE_CONTAINER',
    displayName: 'Reusable Container (Intact)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance:
      'Logged as reusable adoption. Do not microwave or pour boiling acidic stew into scratched melamine.',
    category: 'household',
  },
  BROKEN_MELAMINE_THERMOSET: {
    id: 'BROKEN_MELAMINE_THERMOSET',
    displayName: 'Broken Melamine (Thermoset)',
    stream: 'NON_RECYCLABLE_RESIDUAL',
    dispatchable: false,
    prepGuidance:
      'Thermoset resin cannot be remelted. Blocked from collector dispatch; keep out of burn piles.',
    category: 'household',
  },
  SCRAP_IRON: {
    id: 'SCRAP_IRON',
    displayName: 'Scrap Iron',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Eligible for two-stage weighbridge provenance logging.',
    category: 'shared',
  },
  SCRAP_STEEL: {
    id: 'SCRAP_STEEL',
    displayName: 'Scrap Steel',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Eligible for two-stage weighbridge provenance logging.',
    category: 'shared',
  },
  SCRAP_ALUMINIUM: {
    id: 'SCRAP_ALUMINIUM',
    displayName: 'Scrap Aluminium',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'High scrap value; eligible for weighbridge provenance logging.',
    category: 'shared',
  },
  AUTO_BATTERY_ULAB_12V: {
    id: 'AUTO_BATTERY_ULAB_12V',
    displayName: '12V Starter Battery (Lead-Acid / ULAB)',
    stream: 'AUTO_BATTERY_HAZMAT',
    dispatchable: true,
    requiresHazardCheck: true,
    prepGuidance:
      'Keep upright and NEVER drain acid on soil. Tape terminals and route strictly to EPA-licensed ULAB collectors.',
    category: 'auto',
  },
  AUTO_BATTERY_LI_EV: {
    id: 'AUTO_BATTERY_LI_EV',
    displayName: 'EV / Hybrid / E-Bike Lithium Battery',
    stream: 'AUTO_BATTERY_HAZMAT',
    dispatchable: true,
    requiresHazardCheck: true,
    prepGuidance:
      'High-voltage/thermal risk. Isolate damaged or swollen packs and log EU Battery QR/serial before licensed pickup.',
    category: 'auto',
  },
  AUTO_TYRE_CAR_FLEET: {
    id: 'AUTO_TYRE_CAR_FLEET',
    displayName: 'End-of-Life Vehicle / Fleet Tyre',
    stream: 'AUTO_TYRE_RUBBER',
    dispatchable: true,
    prepGuidance:
      'Keep out of open burn piles. Separate retreadable casings from shred/pyrolysis tyres and log DOT sidewall code.',
    category: 'auto',
  },
  AUTO_RIM_ALUMINIUM: {
    id: 'AUTO_RIM_ALUMINIUM',
    displayName: 'Aluminium Alloy Rim',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance:
      'Remove tyre, rubber valve stem, and steel/lead wheel weights for top CBAM aluminium grade.',
    category: 'auto',
  },
  AUTO_ENGINE_BLOCK_METAL: {
    id: 'AUTO_ENGINE_BLOCK_METAL',
    displayName: 'Engine Block / Cylinder Head / Radiator',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance:
      'Drain motor oil and coolant completely; strip copper wiring looms before weighbridge batching.',
    category: 'auto',
  },
  AUTO_STEEL_CHASSIS_ROTOR: {
    id: 'AUTO_STEEL_CHASSIS_ROTOR',
    displayName: 'Steel Chassis, Brake Rotor or Exhaust Scrap',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance:
      'Keep copper harnesses and rubber bushings separate to preserve low-copper CBAM/ELV steel grade.',
    category: 'auto',
  },
  AUTO_BUMPER_POLYMER: {
    id: 'AUTO_BUMPER_POLYMER',
    displayName: 'Automotive Plastic (Bumper / Housing)',
    stream: 'AUTO_POLYMER_SCRAP',
    dispatchable: true,
    prepGuidance:
      'Remove metal clips, lights, and foam inserts; log molded polymer code (e.g., >PP-EPDM<, >ABS<) for clean regrind.',
    category: 'auto',
  },
};

export const HOUSEHOLD_CLASSES: MaterialClassId[] = (
  Object.values(MATERIALS) as MaterialSpec[]
)
  .filter((m) => m.category === 'household' || m.category === 'shared')
  .map((m) => m.id);

export const AUTO_CLASSES: MaterialClassId[] = (
  Object.values(MATERIALS) as MaterialSpec[]
)
  .filter((m) => m.category === 'auto' || m.category === 'shared')
  .map((m) => m.id);

export function needsMelamineCheck(predicted: MaterialClassId, confidence: number): boolean {
  return (
    confidence < 0.78 &&
    (predicted === 'RIGID_PP_PET' ||
      predicted === 'REUSABLE_CONTAINER' ||
      predicted === 'BROKEN_MELAMINE_THERMOSET')
  );
}

export function needsHazardCheck(
  predicted: MaterialClassId,
  modelFlaggedHazard?: boolean
): boolean {
  return Boolean(MATERIALS[predicted]?.requiresHazardCheck || modelFlaggedHazard);
}