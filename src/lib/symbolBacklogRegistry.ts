// CO2 E.D.G.E. // Circular (EcoCycle)  -  Offline O(1) Standard-Symbol Backlog,
// Campus Department Demand Board & Material Recovery Notes.
// Zero cloud LLM calls required for standard packaging symbols.

export interface SymbolBacklogEntry {
  symbolCode: string;
  materialName: string;
  stream: "DOMESTIC_PLASTIC_PACKAGING" | "ORGANIC_BSF" | "GLASS_REUSE" | "PAPER_UPCYCLE" | "CBAM_SCRAP_METAL" | "NON_RECYCLABLE_RESIDUAL";
  upcyclingBacklogTip: string;
  departmentDemand: {
    department: string;
    requirement: string;
    indicativeExchange: string;
  } | null;
  materialNote: string;
  contaminationGuard: string;
}

export const SYMBOL_BACKLOG_REGISTRY: Record<string, SymbolBacklogEntry> = {
  "PAP 21": {
    symbolCode: "PAP 21",
    materialName: "Uncoated Rigid Paperboard (Cereal / Notebook Cartons)",
    stream: "PAPER_UPCYCLE",
    upcyclingBacklogTip:
      "Trim flat, clean panels into 8 in x 5 in study index cards, lecture flashcard dividers, or notebook backing boards before recycling.",
    departmentDemand: {
      department: "UG Innovation Enclave Makerspace & Study Clubs",
      requirement: "Dry, oil-free, unlined paperboard sheets",
      indicativeExchange: "Campus Makerspace material credit (negotiated on-site)",
    },
    materialNote:
      "Reusing clean paperboard directly avoids pulping, water use, and transport; flat panels cut cleanly into 8x5 index cards or dividers.",
    contaminationGuard:
      "Check inner wall with a drop of water: if glossy PE film or wax beads up, do NOT put in compost or paper-pulp streams.",
  },
  "GL 70": {
    symbolCode: "GL 70",
    materialName: "Clear Glass Bottles (Beverage / Reagent Grade)",
    stream: "GLASS_REUSE",
    upcyclingBacklogTip:
      "Keep caps separate and avoid chipping the neck so bottles can enter direct wash-and-reuse loops instead of energy-heavy cullet melting.",
    departmentDemand: {
      department: "UG Dept. of Chemistry & Marine Sciences (OMI)",
      requirement: "Clean, intact, crack-free clear glass bottles",
      indicativeExchange: "Indicative: GHS 1.50 - 3.00 / bottle or Eco-Club credit (confirmed on-site; Act 987 non-custodial)",
    },
    materialNote:
      "Intact glass containers can be washed and reused without chemical leaching, cutting replacement costs and single-use container waste.",
    contaminationGuard:
      "Never mix broken window glass or ceramics into bottle glass  -  different melting points ruin glass recovery batches.",
  },
  "PET 01": {
    symbolCode: "PET 01",
    materialName: "Clear PET Beverage Bottles (GRA Excise QR Tracked)",
    stream: "DOMESTIC_PLASTIC_PACKAGING",
    upcyclingBacklogTip:
      "Empty, rinse briefly, twist off the HDPE/PP cap, scan the GRA excise QR offline for anti-duplicate credit, and drop in a campus walk-by bin.",
    departmentDemand: {
      department: "UG Sanitation Clubs (GAYO / Campus Drop Bins  -  Track 1 rPET)",
      requirement: "Dry, cap-separated PET bottles (zero food oil)",
      indicativeExchange: "Club leaderboard / partner canteen voucher (Act 987 non-custodial)",
    },
    materialNote:
      "Sugary residue attracts pests and can cause an entire PET sack to be rejected at aggregation; a quick rinse keeps the batch acceptable.",
    contaminationGuard:
      "Strictly segregated in PostgreSQL from Track 2 industrial scrap metals.",
  },
  "PP 05": {
    symbolCode: "PP 05",
    materialName: "Rigid Polypropylene Tubs & Woven-PP ('Ghana Must Go') Sacks",
    stream: "DOMESTIC_PLASTIC_PACKAGING",
    upcyclingBacklogTip:
      "Reuse woven-PP sacks strictly for dry-waste backhaul and outer transport  -  never hot-food contact. Rinse rigid PP tubs for collector batching.",
    departmentDemand: {
      department: "Accra Roaming Collector & Vendor Backhaul Loops",
      requirement: "Intact woven-PP sacks or clean, oil-free rigid PP bowls",
      indicativeExchange: "Returnable backhaul deposit / on-site negotiated rate",
    },
    materialNote:
      "Checkered woven-PP sacks look similar to natural jute. Checking the polymer code avoids food-contact use where frayed fibers shed microplastics.",
    contaminationGuard:
      "Do NOT confuse thermoset melamine bowls with recyclable PP 05  -  melamine cannot be melted or recycled and leaches under boiling stews.",
  },
  "PS 06": {
    symbolCode: "PS 06",
    materialName: "Expanded Polystyrene (EPS / Styrofoam  -  Banned Jan 1, 2027)",
    stream: "NON_RECYCLABLE_RESIDUAL",
    upcyclingBacklogTip:
      "Log in the UG Legon Transition Audit (with surcharge & thermal-leak tags) and transition vendors to sugarcane bagasse, sanitized leaves, or clay asanka.",
    departmentDemand: null,
    materialNote:
      "EPS is ~95% air with minimal informal scrap value, so collectors rarely pick it up. Logging replacements tracks whether vendors move to reusable ware or thin LDPE films.",
    contaminationGuard:
      "Blocked from collector dispatch manifests and organic BSF streams.",
  },
  "KEBAB_WRAP": {
    symbolCode: "KEBAB_WRAP",
    materialName: "Night-Spot Grill Foil / Grease-Soaked Paper & Skewers",
    stream: "NON_RECYCLABLE_RESIDUAL",
    upcyclingBacklogTip:
      "Separate clean outer aluminium foil (ALU 41) from grease-soaked paper and wooden skewers; route dry coconut shells separately to briquette presses.",
    departmentDemand: {
      department: "Old Fadama Coconut Briquette Presses (Dry Husk Only)",
      requirement: "Dry, plastic-free coconut husks/shells (zero pepper sachets or toothpicks)",
      indicativeExchange: "Weighbridge-verified per-kg feedstock rate (HX711 lock)",
    },
    materialNote:
      "Stray LDPE sachets or plastic cutlery inside leaf and husk loads trigger a contamination hold and make the batch unusable for Black Soldier Fly or briquette processing.",
    contaminationGuard:
      "MIL Outlier Guard: Zero plastic spoons, cutlery films, or shito sachets allowed in organic streams.",
  },
  "ALU 41": {
    symbolCode: "ALU 41",
    materialName: "Clean Aluminium Foil Trays, Cans & Secondary Scrap",
    stream: "CBAM_SCRAP_METAL",
    upcyclingBacklogTip:
      "Wipe off food grease and flatten clean foil into a dense ball so small pieces are not lost during sorting.",
    departmentDemand: {
      department: "Accra / Tema Licensed Scrap Hubs (Track 2 Metal Ledger)",
      requirement: "Clean, non-mixed aluminium scrap weighed at hub scale",
      indicativeExchange: "Market scrap rate negotiated on-site at hub weighbridge",
    },
    materialNote:
      "Remelting secondary aluminium uses roughly 95% less electricity than primary smelting, provided alloy sorting and batch provenance are documented.",
    contaminationGuard:
      "Isolated in database enum CBAM_SCRAP_METAL; never mix domestic plastics into metal manifests.",
  },
};

export function lookupSymbolOffline(query: string): SymbolBacklogEntry | null {
  const normalized = query.trim().toUpperCase();
  if (SYMBOL_BACKLOG_REGISTRY[normalized]) {
    return SYMBOL_BACKLOG_REGISTRY[normalized];
  }
  const hit = Object.values(SYMBOL_BACKLOG_REGISTRY).find(
    (entry) =>
      entry.symbolCode.includes(normalized) ||
      entry.materialName.toUpperCase().includes(normalized)
  );
  return hit ?? null;
}