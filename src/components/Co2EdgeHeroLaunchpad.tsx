"use client";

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
          <Link href="/scan" className="edge-btn-gold">
            Open Scanner
          </Link>
          <Link href="/backlog" className="inline-flex min-h-[42px] items-center justify-center rounded-lg border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20">Symbol Backlog</Link>
        </div>
      </div>

      {/* MTN MoMo-Style 4-Tile Quick Action Grid */}
      <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <Link
            href="/backlog"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              0 GPU
            </span>
            <p className="mt-1.5 text-sm font-bold text-white">Symbol Backlog</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">PAP 21, GL 70 & Demand</p>
          </Link>
          <Link
            href="/collector"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              FIELD
            </span>
            <p className="mt-1.5 text-sm font-bold text-white">Collector Feed</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Stage-1 Gate Dispatch</p>
          </Link>
          <Link
            href="/hub"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              HUB
            </span>
            <p className="mt-1.5 text-sm font-bold text-white">Weighbridge</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Stage-2 +/-15% Lock</p>
          </Link>
          <Link
            href="/dashboard"
            className="rounded-xl border border-white/15 bg-white/10 p-3.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <span className="inline-block rounded bg-[#FFCC05]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#FFCC05]">
              IMPACT
            </span>
            <p className="mt-1.5 text-sm font-bold text-white">Live Dashboard</p>
            <p className="mt-0.5 text-xs text-[#CCDCE3]">Zero-PII Zone Analytics</p>
          </Link>
      </div>
    </section>
  );
}