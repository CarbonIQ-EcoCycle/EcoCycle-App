"use client";

import { SuiteIcon } from "./SuiteIcons";
import React from "react";
import Link from "next/link";
import "../styles/co2-edge-fluent.css";
import { Co2TextMark } from "./Co2EdgeLogo";

export default function Co2EdgeHeroLaunchpad() {
  return (
    <section
      className="edge-hero-card p-5 md:p-6"
      style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", sans-serif' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#FFCC05]">
            <Co2TextMark /> - Circular Field OS
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-white md:text-3xl">
            Post-Styrofoam Audits, Offline Scanner & UG Demand
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#CCDCE3]">
            Offline-first 17-class waste classification, GRA excise QR PET interception, two-stage hub weighbridge locks, and campus department upcycling.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/scan" className="edge-btn-gold"><span className="inline-flex items-center gap-1.5"><SuiteIcon name="waste-scan" size={16} tone="steel" /><span>Open Scanner</span></span></Link>
          <Link href="/backlog" className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20"><span className="inline-flex items-center gap-1.5"><SuiteIcon name="waste-scan" size={16} tone="cyan" /><span>Symbol Backlog</span></span></Link>
        </div>
      </div>

      {/* MTN MoMo-Style 4-Tile Quick Action Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Link
            href="/backlog"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <div className="mb-2 flex items-center justify-between gap-2"><span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              0 GPU
            </span><span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white"><SuiteIcon name="waste-scan" size={18} tone="cyan" /></span></div>
            <p className="mt-1.5 text-sm font-bold text-white">Symbol Backlog</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">PAP 21, GL 70 & Demand</p>
          </Link>
          <Link
            href="/collector"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <div className="mb-2 flex items-center justify-between gap-2"><span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              FIELD
            </span><span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white"><SuiteIcon name="collector-route" size={18} tone="ochre" /></span></div>
            <p className="mt-1.5 text-sm font-bold text-white">Collector Feed</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Stage-1 Gate Dispatch</p>
          </Link>
          <Link
            href="/hub"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <div className="mb-2 flex items-center justify-between gap-2"><span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              HUB
            </span><span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white"><SuiteIcon name="weighbridge-lock" size={18} tone="cyan" /></span></div>
            <p className="mt-1.5 text-sm font-bold text-white">Weighbridge</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Stage-2 +/-15% Lock</p>
          </Link>
          <Link
            href="/dashboard"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <div className="mb-2 flex items-center justify-between gap-2"><span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              IMPACT
            </span><span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-white/10 text-white"><SuiteIcon name="mrv-verified" size={18} tone="cyan" /></span></div>
            <p className="mt-1.5 text-sm font-bold text-white">Live Dashboard</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Zero-PII Zone Analytics</p>
          </Link>
      </div>
    </section>
  );
}