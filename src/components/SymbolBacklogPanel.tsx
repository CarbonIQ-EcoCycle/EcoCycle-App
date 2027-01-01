"use client";

import React, { useState } from "react";
import Link from "next/link";
import { SYMBOL_BACKLOG_REGISTRY, SymbolBacklogEntry } from "../lib/symbolBacklogRegistry";

const SYMBOL_KEYS = Object.keys(SYMBOL_BACKLOG_REGISTRY);

export default function SymbolBacklogPanel() {
  const [selectedCode, setSelectedCode] = useState<string>("PAP 21");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const filteredKeys = SYMBOL_KEYS.filter((k) => {
    if (!searchTerm.trim()) return true;
    const item = SYMBOL_BACKLOG_REGISTRY[k];
    const q = searchTerm.trim().toLowerCase();
    return (
      item.symbolCode.toLowerCase().includes(q) ||
      item.materialName.toLowerCase().includes(q)
    );
  });

  const entry: SymbolBacklogEntry =
    SYMBOL_BACKLOG_REGISTRY[selectedCode] ?? SYMBOL_BACKLOG_REGISTRY["PAP 21"];

  return (
    <div className="space-y-5">
      {/* MTN MoMo-Style Executive Hero Card */}
      <section className="edge-hero-card p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#FFCC05]">
              CO<sub>2</sub> E.D.G.E. &middot; Offline O(1) Circular Intelligence
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-white md:text-3xl">
              Packaging Symbols &amp; UG Campus Demand
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#CCDCE3]">
              Instant zero-cloud upcycling tips, verified University of Ghana department demand, and behavioral sustainability guidance.
            </p>
          </div>
          <Link href="/scan" className="edge-btn-gold">Open Scanner</Link>
        </div>

        {/* Search Input + Quick Symbol Tiles */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <input id="eco-symbolbacklogpanel-filter-symbol-or-material-e-" name="eco-symbolbacklogpanel-filter-symbol-or-material-e-" aria-label={"Filter symbol or material (e.g. PAP 21, GL 70, PET 01)..."}
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter symbol or material (e.g. PAP 21, GL 70, PET 01)..."
            className="h-11 flex-1 rounded-lg border border-white/20 bg-white px-3.5 text-sm text-[#242424] placeholder:text-[#707070] focus:border-[#FFCC05] focus:outline-none"
          />
          <span className="inline-flex h-11 items-center justify-center rounded-lg border border-white/20 bg-white/10 px-4 text-xs font-semibold text-white">
            0 GPU &middot; Works Offline
          </span>
        </div>
      </section>

      {/* Symbol Tile Bar */}
      <div className="flex flex-wrap gap-2">
        {filteredKeys.map((code) => {
          const active = selectedCode === code;
          return (
            <button
              key={code}
              type="button"
              onClick={() => setSelectedCode(code)}
              className={`min-h-[40px] rounded-lg border px-4 text-xs font-bold transition ${
                active
                  ? "border-[#004F71] bg-[#004F71] text-white shadow-sm"
                  : "border-[#D1D1D1] bg-white text-[#242424] hover:bg-[#F5F5F5]"
              }`}
            >
              {code}
            </button>
          );
        })}
      </div>

      {/* Fluent 2 Two-Column Detail Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <article className="edge-card p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-[#EBF3FC] px-2.5 py-0.5 text-[11px] font-bold text-[#0F6CBD]">
              {entry.symbolCode}
            </span>
            <span className="text-[11px] font-semibold text-[#616161]">{entry.stream}</span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-[#242424]">{entry.materialName}</h2>

          <div className="mt-4 rounded-xl border border-[#E0E0E0] bg-[#FAFAFA] p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-[#004F71]">
              Offline Upcycling Backlog Tip
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#242424]">
              {entry.upcyclingBacklogTip}
            </p>
          </div>

          <div className="mt-4 rounded-lg border border-[#F5D67B] bg-[#FFF9E6] p-3 text-xs text-[#664100]">
            <strong>Contamination Guard:</strong> {entry.contaminationGuard}
          </div>
        </article>

        <div className="flex flex-col gap-4">
          <article className="edge-card p-5">
            <p className="text-xs font-bold uppercase tracking-wide text-[#0F6CBD]">
              Department &amp; Local Demand Board
            </p>
            {entry.departmentDemand ? (
              <div className="mt-2.5 space-y-2 text-sm">
                <p className="font-bold text-[#242424]">{entry.departmentDemand.department}</p>
                <p className="text-[#616161]">
                  <strong className="text-[#242424]">Spec:</strong> {entry.departmentDemand.requirement}
                </p>
                <div className="rounded-lg bg-[#E6F4EA] px-3 py-2 text-xs font-semibold text-[#107C10]">
                  {entry.departmentDemand.indicativeExchange}
                </div>
              </div>
            ) : (
              <p className="mt-2 text-sm text-[#616161]">
                Prohibited or residual stream - log in the UG Legon transition audit only.
              </p>
            )}
          </article>

          <article className="rounded-xl bg-[#003654] p-5 text-white shadow-sm">
            <p className="text-xs font-bold uppercase tracking-wide text-[#FFCC05]">
              Material Note
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#EBF3FC]">
              {entry.materialNote}
            </p>
          </article>
        </div>
      </div>
    </div>
  );
}