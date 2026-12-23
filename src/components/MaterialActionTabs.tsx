'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Layers,
  Recycle,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';

type ActionTabId = 'REUSE' | 'GRANULATE' | 'LOCAL_SAFETY';

interface MaterialGuide {
  title: string;
  localTerms: string;
  hubTag: string;
  reuseTips: string[];
  granulateTips: string[];
  localSafetyTips: string[];
  safetyWarning?: string;
}

function resolveGuide(materialClass: string): MaterialGuide {
  const id = materialClass.toUpperCase();

  if (id === 'GLASS_BOTTLE_CULLET' || id.includes('GLASS')) {
    return {
      title: 'Glass Bottles & Cullet — AI Circular Action Guide',
      localTerms: 'Local terms: Bottle (Crate Return), Broken Glass / Cullet, Sack of Bottles',
      hubTag: 'NON-CBAM LOCAL GLASS',
      reuseTips: [
        'Keep intact beer, malt, sobolo, and beverage bottles unbroken for brewery crate deposit or local drink-vendor buyback.',
        'Sort clear (flint), green, and amber/brown glass separately — color-sorted glass earns higher Accra aggregator prices.',
        'Remove metal crown corks, aluminium tamper rings, and plastic labels before handing over.',
      ],
      granulateTips: [
        'Granulate non-returnable or cracked bottles into fine glass cullet (1–5 mm) to replace quarry sand in terrazzo floors, interlocking paving blocks, and concrete aggregate.',
        'Batch clean cullet in woven sacks for EcoCycle hub weigh-in (Stage-2 weighed; zero EU CBAM metal overlap).',
        'Coarse tumbled cullet also works as drainage gravel in planter beds and soakaways.',
      ],
      localSafetyTips: [
        'Cemented Security Fence (Local Practice): Clean broken glass shards are commonly embedded into fresh mortar atop compound walls as an anti-intruder barrier.',
        'If reusing shards on a cemented wall, keep shards uniform, embed at least half their height in wet mortar, and never sweep leftover dust into street drains.',
        'Higher-Value Alternative: Granulating intact or broken glass at a hub eliminates cut hazards and turns dead glass into revenue-bearing paving aggregate.',
      ],
      safetyWarning:
        'SAFETY GUARD: Never crush or handle broken glass bare-handed. Always wear thick leather/cut-resistant gloves, eye goggles, and a dust mask (silica/glass dust hazard).',
    };
  }

  if (id === 'RESPONSIBLE_TIMBER_KRAFT') {
    return {
      title: 'Responsibly Sourced Timber & Kraft Packaging (FLEGT / FSC)',
      localTerms: 'Local terms: Brown Paper Bag, Timber Box / Crate, Wood Cutlery, Kraft Bundle',
      hubTag: 'FLEGT-VPA LEGAL TIMBER',
      reuseTips: [
        'Verify Ghana Forestry Commission FLEGT-VPA or FSC chain-of-custody marks so takeaway swaps never drive illegal logging.',
        'Reuse clean kraft carrier bags and wooden food crates across restaurant backhaul deliveries before recycling.',
      ],
      granulateTips: [
        'Clean, grease-free kraft paper and wood-pulp boxes bundle flat into paper bales for local cardboard repulping.',
        'Untreated wooden cutlery and clean sawdust/offcuts chip cleanly into compost carbon bulking or biomass briquette binder.',
      ],
      localSafetyTips: [
        'Do not mix oil-soaked or plastic-laminated kraft into dry paper recycling bales — route unlined soiled kraft to organic composting instead.',
        'Keep plastic spoons and sauce tubs out of unlined kraft/wood batches to avoid MIL contamination flags.',
      ],
    };
  }

  if (id === 'PALM_KERNEL_SHELL' || id === 'COCONUT_HUSK_BRIQUETTE') {
    return {
      title: 'High-Heat Briquette Biomass (PKS / Coconut Husk)',
      localTerms: 'Local terms: Adwe Shells (PKS), Dry Coconut Husk, Briquette Sack / Bay',
      hubTag: 'EDGE CH-02 BRIQUETTE FEED',
      reuseTips: [
        'Air-dry shells and husks off bare wet soil to keep moisture low for hotter, cleaner grill combustion.',
        'Route clean sacks straight to CarbonIQ Edge CH-05 HX711 scale locks to unlock CH-02 commercial grill MRV credits.',
      ],
      granulateTips: [
        'Carbonize Palm Kernel Shells (~16–19 MJ/kg) alone or blended with crushed coconut husk char using cassava starch or EFB fiber as binder.',
        'Screen fines into agricultural biochar to enrich peri-urban vegetable soils around Accra.',
      ],
      localSafetyTips: [
        'Strip every piece of rubber, sachet film, and plastic cutlery before carbonizing — burning plastic releases toxic fumes and fails MIL purity checks.',
        'Use an active wall exhaust hood (CarbonIQ Edge Relay 1) in enclosed chofi / suya grill booths.',
      ],
    };
  }

  if (id === 'PALM_EFB_FIBER' || id === 'NATURAL_LEAF_LINER' || id === 'UNLINED_AGRI_FIBER') {
    return {
      title: 'Organic Fiber & Leaf Liner (Post-2027 EPS Substitute)',
      localTerms: 'Local terms: Waakye / Plantain Leaf, Palm EFB Stalks, Unlined Takeaway Pack',
      hubTag: 'POST-EPS ORGANIC / BSF',
      reuseTips: [
        'Pair fresh plantain or waakye leaves with reusable lead-free Ghanaian clay asankas for dine-in meals.',
        'Use clean Palm EFB stalks as local oyster mushroom (domo) substrate before final composting.',
      ],
      granulateTips: [
        'Shred and wash Palm EFB fiber into molded unlined takeaway bowls replacing banned EPS Styrofoam.',
        'Route food-soiled leaf liners and unlined agri-fiber straight to Black Soldier Fly (BSF) larvae or municipal compost bays.',
      ],
      localSafetyTips: [
        'Zero-Plastic Rule: One plastic fork or shito PP tub inside a leaf or EFB batch triggers a hard MIL Organic Contamination Alert.',
      ],
    };
  }

  if (
    id.includes('FILM') ||
    id.includes('LDPE') ||
    id.includes('SACHET') ||
    id.includes('POLYTHENE') ||
    id.includes('BAG') ||
    id.includes('EPS') ||
    id.includes('STYROFOAM')
  ) {
    return {
      title: 'Rubber / Polythene Film & Foam — Local Market Guide',
      localTerms:
        'Local terms: Rubber (Margarine ~0.5kg · Half ~1.25kg · Olonka ~2.5kg · Apapaye 5kg+) · Wholesale: Polythene Bags Bundle (100) / Sack (1,000) / Bay (2,500)',
      hubTag: 'DOMESTIC PLASTIC EPR',
      reuseTips: [
        'Shake dry and stack clean Olonka and Apapaye carrier rubbers for repeat market errands before recycling.',
        'For restaurants ordering by the Polythene Bags Bundle, Sack, or Bay, switch on CarbonIQ Supply to equivalent-size FLEGT kraft or Palm EFB packs ahead of the Jan 1, 2027 EPS ban.',
      ],
      granulateTips: [
        'Keep clean LDPE rubber and pure-water sachets separate from food sludge — clean film granulates into pellets for paving tiles, bin liners, and refuse sacks.',
        'Compress clean film into tight sacks or bays for higher per-kg pickup value at EcoCycle hubs.',
      ],
      localSafetyTips: [
        'Never burn rubber, sachets, or Styrofoam packs in open compound fires — open burning emits dioxins and black carbon.',
        'Never use black/recycled carrier rubber directly over piping-hot soup or waakye; use waakye leaves or food-grade unlined fiber liners.',
      ],
      safetyWarning:
        'HEALTH GUARD: Avoid wrapping boiling-hot food directly in thin polythene rubber and never burn plastic film outdoors.',
    };
  }

  if (id.includes('ALUMINIUM') || id.includes('METAL') || id.includes('STEEL') || id.includes('TIN')) {
    return {
      title: 'Scrap Metal & Foil — High-Value Recovery Guide',
      localTerms: 'Local terms: Margarine Tin, Milo/Milk Tin, Foil Pack, Scrap Metal Sack',
      hubTag: 'STAGE-2 METAL / CBAM CHECK',
      reuseTips: [
        'Rinse food residue from foil trays and tins so smelters do not discount weight for contamination.',
        'Separate magnetic steel/tin cans from non-magnetic aluminium cans and foil before weighbridge intake.',
      ],
      granulateTips: [
        'Crush flat or bale clean aluminium to cut transport volume by up to 70% before Stage-2 HX711 hub lock.',
        'Verified ferrous and aluminium scrap streams route cleanly into CarbonIQ CBAM provenance ledgers.',
      ],
      localSafetyTips: [
        'Watch sharp sheared edges on opened milk/margarine tins and foil trays; handle compacted bales with work gloves.',
      ],
    };
  }

  return {
    title: 'Rigid Packaging & Container — AI Circular Action Guide',
    localTerms: 'Local terms: Rubber Bottle / Gallon, Sauce Tub, GS1 603 Bottle, Sack / Bay',
    hubTag: 'DOMESTIC EPR / HUB RECYCLE',
    reuseTips: [
      'Empty, rinse briefly, and separate the HDPE/PP cap from clear PET bottles (tracked via GS1 603 cap-separation bonus).',
      'Reuse sturdy food-grade PP tubs for dry kitchen storage (gari, beans, spices) before recycling.',
    ],
    granulateTips: [
      'Clean clear PET bottles (e.g., Real Vine / Mensdo) flake into high-value rPET hot-wash granules for bottle-to-bottle or fiber spinning.',
      'Color-sorted rigid HDPE/PP tubs shred cleanly into injection-molded crates, buckets, and chairs.',
    ],
    localSafetyTips: [
      'Do not reuse single-use PET water/drink bottles indefinitely in hot sunlight or for storing kerosene/chemicals.',
    ],
  };
}

export default function MaterialActionTabs({ materialClass }: { materialClass: string }) {
  const [tab, setTab] = useState<ActionTabId>('REUSE');
  const guide = useMemo(() => resolveGuide(materialClass), [materialClass]);

  const activeItems =
    tab === 'REUSE'
      ? guide.reuseTips
      : tab === 'GRANULATE'
        ? guide.granulateTips
        : guide.localSafetyTips;

  return (
    <div className="mt-4 rounded-2xl border border-[#D6D3CD] bg-[#F7F6F2] p-4 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#D97706]">
            <Sparkles className="h-3.5 w-3.5" />
            AI WHAT-TO-DO GUIDE
          </p>
          <h4 className="mt-0.5 text-sm font-extrabold text-[#111317]">{guide.title}</h4>
        </div>
        <span className="rounded-md bg-[#111317] px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
          {guide.hubTag}
        </span>
      </div>

      {/* Local Market Vocabulary Pill */}
      <p className="rounded-xl border border-[#D6D3CD] bg-white px-3 py-1.5 font-mono text-[11px] font-semibold text-[#57534E]">
        {guide.localTerms}
      </p>

      {/* 3 Interactive Action Tabs */}
      <div className="grid grid-cols-3 gap-1.5 font-mono text-[11px]">
        <button
          type="button"
          onClick={() => setTab('REUSE')}
          className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold transition ${
            tab === 'REUSE'
              ? 'border-[#111317] bg-[#111317] text-white'
              : 'border-[#D6D3CD] bg-white text-[#111317] hover:border-[#D97706]'
          }`}
        >
          <Recycle className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Reuse / Return</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('GRANULATE')}
          className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold transition ${
            tab === 'GRANULATE'
              ? 'border-[#111317] bg-[#111317] text-white'
              : 'border-[#D6D3CD] bg-white text-[#111317] hover:border-[#D97706]'
          }`}
        >
          <Layers className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Granulate</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('LOCAL_SAFETY')}
          className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 font-bold transition ${
            tab === 'LOCAL_SAFETY'
              ? 'border-[#111317] bg-[#111317] text-white'
              : 'border-[#D6D3CD] bg-white text-[#111317] hover:border-[#D97706]'
          }`}
        >
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">Local &amp; Safety</span>
        </button>
      </div>

      {/* Tab Content */}
      <ul className="space-y-2 rounded-xl border border-[#D6D3CD] bg-white p-3 text-xs text-[#111317]">
        {activeItems.map((tip) => (
          <li key={tip} className="flex items-start gap-2 leading-relaxed">
            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>{tip}</span>
          </li>
        ))}
      </ul>

      {guide.safetyWarning && (
        <div className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{guide.safetyWarning}</span>
        </div>
      )}
    </div>
  );
}