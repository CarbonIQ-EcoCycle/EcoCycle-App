'use client';

import MaterialActionTabs from '@/components/MaterialActionTabs';

import React from 'react';
import { AlertTriangle, Barcode, CheckCircle2, Flame, ShieldAlert } from 'lucide-react';
import {
  ACCESSORY_CONTAMINANTS,
  MENSDO_FALLBACK_SKU,
  evaluateOrganicContamination,
  lookupGhanaSku,
  type AccessoryContaminant,
} from '@/lib/ghanaSkuRegistry';

interface FieldAuditAddonsProps {
  materialClass: string;
  ean13Barcode: string;
  onEan13Change: (val: string) => void;
  capSeparated: boolean;
  onCapSeparatedChange: (val: boolean) => void;
  accessories: AccessoryContaminant[];
  onToggleAccessory: (id: AccessoryContaminant) => void;
  commercialKiosk: boolean;
  onCommercialKioskChange: (val: boolean) => void;
  onSelectPetPreset: (weightKg: string) => void;
}

export default function FieldAuditAddons({
  materialClass,
  ean13Barcode,
  onEan13Change,
  capSeparated,
  onCapSeparatedChange,
  accessories,
  onToggleAccessory,
  commercialKiosk,
  onCommercialKioskChange,
  onSelectPetPreset,
}: FieldAuditAddonsProps) {
  const skuCheck = lookupGhanaSku(ean13Barcode);
  const milGuard = evaluateOrganicContamination(materialClass, accessories);

  return (
    <div className="space-y-3 rounded-xl border border-[#D6D3CD] bg-[#F7F6F2] p-3.5">
      {/* 1. Offline O(1) GS1 Ghana 603 Barcode Fast-Path */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#111317]">
            <Barcode className="h-3.5 w-3.5 text-[#D97706]" />
            GS1 Ghana 603 EPR Barcode (Offline O(1))
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                onEan13Change('6034000165838');
                onSelectPetPreset('0.024');
              }}
              className="rounded border border-[#D6D3CD] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#111317] hover:border-[#D97706]"
            >
              Real Vine 603
            </button>
            <button
              type="button"
              onClick={() => {
                onEan13Change('6030000000000');
                onSelectPetPreset(String(MENSDO_FALLBACK_SKU.estDryWeightKg));
              }}
              className="rounded border border-[#D6D3CD] bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-[#111317] hover:border-[#D97706]"
            >
              Mensdo PET
            </button>
          </div>
        </div>

        <input id="eco-fieldauditaddons-auto-read-from-bottle-photo-" name="eco-fieldauditaddons-auto-read-from-bottle-photo-" aria-label={"Auto-read from bottle photo or type 603... EAN-13"}
          type="text"
          inputMode="numeric"
          maxLength={14}
          placeholder="Auto-read from bottle photo or type 603... EAN-13"
          value={ean13Barcode}
          onChange={(e) => {
            const next = e.target.value.replace(/\D/g, '');
            onEan13Change(next);
            const hit = lookupGhanaSku(next);
            if (hit.record) onSelectPetPreset(String(hit.record.estDryWeightKg));
          }}
          className="w-full rounded-lg border border-[#D6D3CD] bg-white px-3 py-2 font-mono text-xs font-bold tabular-nums text-[#111317] focus:border-[#111317] focus:outline-none"
        />

        {skuCheck.record ? (
          <div className="rounded-lg border border-[#111317] bg-white p-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 font-bold text-[#111317]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#D97706]" />
                {skuCheck.record.brandName} &bull; {skuCheck.record.oldFadamaGrade}
              </span>
              {skuCheck.record.fdaRegNo && (
                <span className="rounded bg-[#EFECE6] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#111317]">
                  {skuCheck.record.fdaRegNo}
                </span>
              )}
            </div>
            <p className="mt-1 text-[11px] text-[#57534E]">{skuCheck.record.prepInstruction}</p>
          </div>
        ) : skuCheck.isGs1Ghana ? (
          <p className="font-mono text-[11px] font-semibold text-[#57534E]">
            GS1 Ghana 603 prefix detected ({skuCheck.validEan13 ? 'valid check digit' : 'unverified check digit'}) &mdash; logged for domestic EPR ledger.
          </p>
        ) : null}

        {materialClass === 'RIGID_PP_PET' && (
          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-semibold text-[#111317]">
            <input id="eco-fieldauditaddons-input" name="eco-fieldauditaddons-input"
              type="checkbox"
              checked={capSeparated}
              onChange={(e) => onCapSeparatedChange(e.target.checked)}
              className="h-4 w-4 accent-[#111317]"
            />
            White HDPE/PP cap &amp; tamper ring separated (top Old Fadama clear PET grade)
          </label>
        )}
      </div>

      {/* 2. MIL Rare-Outlier Accessory Plastic Leakage Chips */}
      <div className="space-y-1.5 border-t border-[#D6D3CD] pt-3">
        <span className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[#111317]">
          Accessory Plastic Leakage (MIL Bag Check)
        </span>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(ACCESSORY_CONTAMINANTS) as AccessoryContaminant[]).map((id) => {
            const spec = ACCESSORY_CONTAMINANTS[id];
            const active = accessories.includes(id);
            return (
              <button
                key={id}
                type="button"
                onClick={() => onToggleAccessory(id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                  active
                    ? spec.breaksBsfOrganic
                      ? 'border-red-600 bg-red-600 text-white'
                      : 'border-[#111317] bg-[#111317] text-amber-400'
                    : 'border-[#D6D3CD] bg-white text-[#57534E] hover:border-[#111317] hover:text-[#111317]'
                }`}
              >
                {spec.label}
              </button>
            );
          })}
        </div>

        {milGuard.isContaminated && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-red-300 bg-red-50 p-2.5 text-xs font-semibold text-red-900">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>
              <strong>MIL Organic Contamination Alert:</strong> Single plastic accessory ({milGuard.blockers.join(', ')}) contaminates this BSF / briquette organic load. Remove before hub dispatch.
            </span>
          </div>
        )}
      </div>

      {/* 3. Commercial Grill Kiosk / Night-Spot Tag (Smoke + Cooling + Briquettes Loop) */}
      <div className="border-t border-[#D6D3CD] pt-2.5">
        <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#D6D3CD] bg-white px-3 py-2 text-xs font-semibold text-[#111317]">
          <input id="eco-fieldauditaddons-input-1" name="eco-fieldauditaddons-input-1"
            type="checkbox"
            checked={commercialKiosk}
            onChange={(e) => onCommercialKioskChange(e.target.checked)}
            className="h-4 w-4 accent-[#D97706]"
          />
          <Flame className="h-3.5 w-3.5 text-[#D97706]" />
          <span>Commercial Grill / Restaurant Kiosk Node (Briquettes + Bulk PET Loop)</span>
        </label>
        {(materialClass === 'COCONUT_HUSK_BRIQUETTE' || materialClass === 'PALM_KERNEL_SHELL') && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#92400E]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Stage-2 HX711 weighbridge lock unlocks CarbonIQ Edge CH-02 Briquette MRV (PKS / Coconut blend).
          </p>
        )}
        {materialClass === 'PALM_EFB_FIBER' && (
          <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-[#92400E]">
            <AlertTriangle className="h-3.5 w-3.5" />
            Routes to unlined post-2027 EPS takeaway pulp mills or briquette binder (Stage-2 weighed).
          </p>
        )}
      </div>
    
      <MaterialActionTabs materialClass={materialClass} />
    </div>
  );
}