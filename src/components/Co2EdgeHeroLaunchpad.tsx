"use client";

import React from "react";
import Link from "next/link";
import { SuiteIcon } from "./SuiteIcons";
import "../styles/co2-edge-fluent.css";

const QUICK_ACTIONS = [
  {
    href: "/scan",
    label: "Scan Item",
    tooltip: "AI waste & GRA bottle scanner",
    icon: "waste-scan" as const,
    tone: "cyan" as const,
  },
  {
    href: "/backlog",
    label: "Symbol Guide",
    tooltip: "Offline recycling codes & UG demand",
    icon: "mrv-verified" as const,
    tone: "gold" as const,
  },
  {
    href: "/collector",
    label: "Pickups",
    tooltip: "Collector feed & Stage-1 dispatch",
    icon: "collector-route" as const,
    tone: "ochre" as const,
  },
  {
    href: "/hub",
    label: "Weighbridge",
    tooltip: "Hub Stage-2 verification lock",
    icon: "weighbridge-lock" as const,
    tone: "cyan" as const,
  },
];

export default function Co2EdgeHeroLaunchpad() {
  return (
    <section
      aria-label="Quick actions"
      className="rounded-2xl border border-[#E2DFD7] bg-[#003654] p-3.5 sm:p-4 text-white shadow-xs"
      style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", sans-serif' }}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <p className="text-xs font-bold tracking-wide text-[#CCDCE3]">
          What do you want to do?
        </p>
        <span className="font-mono text-[10px] font-semibold text-[#FFCC05]">
          Tap to start
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {QUICK_ACTIONS.map((item) => (
          <Link
            key={item.label}
            href={item.href}
            title={item.tooltip}
            aria-label={`${item.label}: ${item.tooltip}`}
            className="group relative flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-left text-white transition hover:border-[#FFCC05]/60 hover:bg-white/15"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
              <SuiteIcon name={item.icon} size={18} tone={item.tone} />
            </span>
            <span className="text-xs sm:text-sm font-bold leading-tight">{item.label}</span>
            <span
              role="tooltip"
              className="pointer-events-none hidden sm:block absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#111317] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg ring-1 ring-white/15 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {item.tooltip}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}