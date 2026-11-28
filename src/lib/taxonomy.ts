export type MaterialStream =
  | 'DOMESTIC_PLASTIC_PACKAGING'
  | 'CBAM_SCRAP_METAL'
  | 'E_WASTE'
  | 'ORGANIC_BSF'
  | 'NON_RECYCLABLE_RESIDUAL';

export type MaterialClassId =
  | 'EPS_STYROFOAM'
  | 'RIGID_PP_PET'
  | 'LINED_PAPER_CARTON'
  | 'UNLINED_AGRI_FIBER'
  | 'ALUMINIUM_FOIL_TRAY'
  | 'THIN_LDPE_BAG'
  | 'REUSABLE_CONTAINER'
  | 'BROKEN_MELAMINE_THERMOSET'
  | 'SCRAP_IRON'
  | 'SCRAP_STEEL'
  | 'SCRAP_ALUMINIUM';

export type SurchargeBucket = 'NONE' | 'LOW' | 'HIGH';
export type ThermalIntegrity = 'INTACT' | 'SOFTENED_OR_LEAKED';
export type BatchStatus = 'OPEN' | 'IN_TRANSIT' | 'VERIFIED' | 'DISCREPANCY_REVIEW';

export interface MaterialSpec {
  id: MaterialClassId;
  displayName: string;
  stream: MaterialStream;
  dispatchable: boolean;
  prepGuidance: string;
}

export const MATERIALS: Record<MaterialClassId, MaterialSpec> = {
  EPS_STYROFOAM: {
    id: 'EPS_STYROFOAM',
    displayName: 'Styrofoam (EPS)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Not recyclable locally. Keep out of open burn piles.'
  },
  RIGID_PP_PET: {
    id: 'RIGID_PP_PET',
    displayName: 'Rigid Plastic (PP / PET)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: true,
    prepGuidance: 'Rinse stew/oil residue before listing so collectors accept it.'
  },
  LINED_PAPER_CARTON: {
    id: 'LINED_PAPER_CARTON',
    displayName: 'Plastic/Wax-Lined Paper',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Hidden plastic/wax barrier—do not mix into compost or BSF feed.'
  },
  UNLINED_AGRI_FIBER: {
    id: 'UNLINED_AGRI_FIBER',
    displayName: 'Unlined Agri-Fiber (Bagasse/Bamboo)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Compostable only if genuinely unlined and melamine-free.'
  },
  ALUMINIUM_FOIL_TRAY: {
    id: 'ALUMINIUM_FOIL_TRAY',
    displayName: 'Aluminium Foil Tray',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Wipe food scraps clean and bundle for scrap metal collectors.'
  },
  THIN_LDPE_BAG: {
    id: 'THIN_LDPE_BAG',
    displayName: 'Thin Polythene ("Rubber") Bag',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Low scrap value when soiled; avoid serving boiling food inside.'
  },
  REUSABLE_CONTAINER: {
    id: 'REUSABLE_CONTAINER',
    displayName: 'Reusable Container (Intact)',
    stream: 'DOMESTIC_PLASTIC_PACKAGING',
    dispatchable: false,
    prepGuidance: 'Logged as reusable adoption. Do not microwave or pour boiling acidic stew into scratched melamine.'
  },
  BROKEN_MELAMINE_THERMOSET: {
    id: 'BROKEN_MELAMINE_THERMOSET',
    displayName: 'Broken Melamine (Thermoset)',
    stream: 'NON_RECYCLABLE_RESIDUAL',
    dispatchable: false,
    prepGuidance: 'Thermoset resin cannot be remelted. Blocked from collector dispatch; keep out of burn piles.'
  },
  SCRAP_IRON: {
    id: 'SCRAP_IRON',
    displayName: 'Scrap Iron',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Eligible for two-stage weighbridge provenance logging.'
  },
  SCRAP_STEEL: {
    id: 'SCRAP_STEEL',
    displayName: 'Scrap Steel',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'Eligible for two-stage weighbridge provenance logging.'
  },
  SCRAP_ALUMINIUM: {
    id: 'SCRAP_ALUMINIUM',
    displayName: 'Scrap Aluminium',
    stream: 'CBAM_SCRAP_METAL',
    dispatchable: true,
    prepGuidance: 'High scrap value; eligible for weighbridge provenance logging.'
  }
};

export function needsMelamineCheck(predicted: MaterialClassId, confidence: number): boolean {
  return (
    confidence < 0.78 &&
    (predicted === 'RIGID_PP_PET' ||
      predicted === 'REUSABLE_CONTAINER' ||
      predicted === 'BROKEN_MELAMINE_THERMOSET')
  );
}
