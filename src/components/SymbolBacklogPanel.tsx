"use client";

import React, { useState } from "react";
import { SYMBOL_BACKLOG_REGISTRY, SymbolBacklogEntry } from "../lib/symbolBacklogRegistry";

const SYMBOL_KEYS = Object.keys(SYMBOL_BACKLOG_REGISTRY);

export default function SymbolBacklogPanel() {
  const [selectedCode, setSelectedCode] = useState<string>("PAP 21");
  const entry: SymbolBacklogEntry = SYMBOL_BACKLOG_REGISTRY[selectedCode];

  return (
    <section className="rounded-xl border border-stone-300 bg-white p-5 text-[#111317] shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#D97706]">
            CO2 E.D.G.E. // CIRCULAR â€” OFFLINE O(1) SYMBOL BACKLOG
          </p>
          <h2 className="mt-1 text-xl font-bold text-[#111317]">
            Standard Packaging Symbols, UG Department Demand &amp; Psycho-Education
          </h2>
        </div>
        <span className="rounded bg-[#111317] px-2.5 py-1 font-mono text-xs text-white">
          0 GPU / 100% OFFLINE
        </span>
      </div>

      {/* Symbol Selector Pills */}
      <div className="mt-4 flex flex-wrap gap-2">
        {SYMBOL_KEYS.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => setSelectedCode(code)}
            className={`rounded-md border px-3 py-1.5 font-mono text-xs font-semibold transition ${
              selectedCode === code
                ? "border-[#111317] bg-[#111317] text-white"
                : "border-stone-300 bg-[#F7F6F2] text-[#111317] hover:border-stone-500"
            }`}
          >
            {code}
          </button>
        ))}
      </div>

      {/* Selected Symbol Card */}
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-stone-200 bg-[#F7F6F2] p-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase text-[#1D4ED8]">
              {entry.symbolCode} &bull; {entry.stream}
            </span>
          </div>
          <h3 className="mt-1 text-base font-bold text-[#111317]">{entry.materialName}</h3>

          <div className="mt-3">
            <p className="font-mono text-[11px] font-bold uppercase text-stone-600">
              Offline Upcycling Backlog Tip
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#111317]">
              {entry.upcyclingBacklogTip}
            </p>
          </div>

          <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-2.5 text-xs text-amber-950">
            <strong>Contamination Guard:</strong> {entry.contaminationGuard}
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="rounded-lg border border-stone-200 bg-[#F7F6F2] p-4">
            <p className="font-mono text-[11px] font-bold uppercase text-[#1D4ED8]">
              Verified Campus / Local Demand Board
            </p>
            {entry.departmentDemand ? (
              <div className="mt-2 space-y-1.5 text-sm">
                <p className="font-semibold text-[#111317]">{entry.departmentDemand.department}</p>
                <p className="text-stone-700">
                  <strong>Spec:</strong> {entry.departmentDemand.requirement}
                </p>
                <p className="font-mono text-xs font-semibold text-[#D97706]">
                  {entry.departmentDemand.indicativeExchange}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-stone-600">
                No reuse demand (prohibited / residual stream). Log in transition audit only.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-stone-800 bg-[#111317] p-4 text-stone-100">
            <p className="font-mono text-[11px] font-bold uppercase text-[#D97706]">
              Sustainability Psycho-Education
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-stone-200">
              {entry.psychoEducation}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}