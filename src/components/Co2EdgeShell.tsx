"use client";

import { SuiteIcon } from "./SuiteIcons";
import React from "react";
import Link from "next/link";
import "../styles/co2-edge-fluent.css";

interface Co2EdgeShellProps {
  moduleTitle: string;
  moduleSubtitle: string;
  children: React.ReactNode;
}

function renderShellNavIcon(item: {
  id?: string;
  href?: string;
  localHref?: string;
  name?: string;
  label?: string;
  title?: string;
}) {
  const key = `${item.id ?? ""} ${item.localHref ?? ""} ${item.href ?? ""} ${item.name ?? ""} ${item.label ?? ""} ${item.title ?? ""}`.toLowerCase();
  if (/\/water\b|ch-06|\bwater\b/.test(key)) {
    return <SuiteIcon name="water-shield" size={16} tone="cyan" />;
  }
  if (/\/co2-edge\b|hardware|\bedge\b/.test(key)) {
    return <SuiteIcon name="edge-hardware" size={16} tone="cyan" />;
  }
  if (/\/backlog\b|\/scan\b|circular|backlog|ecocycle/.test(key)) {
    return <SuiteIcon name="waste-scan" size={16} tone="cyan" />;
  }
  if (/dvla|mobility|\bvin\b/.test(key)) {
    return <SuiteIcon name="dvla-chassis" size={16} tone="gold" />;
  }
  if (/footprint|supply|briquette/.test(key)) {
    return <SuiteIcon name="clean-supply" size={16} tone="ochre" />;
  }
  if (/\/collector\b|collector/.test(key)) {
    return <SuiteIcon name="collector-route" size={16} tone="ochre" />;
  }
  if (/\/hub\b|weighbridge/.test(key)) {
    return <SuiteIcon name="weighbridge-lock" size={16} tone="steel" />;
  }
  if (/\/gold\b|clean gold/.test(key)) {
    return <SuiteIcon name="clean-gold" size={16} tone="gold" />;
  }
  return <SuiteIcon name="mrv-verified" size={16} tone="cyan" />;
}

const SUITE_APPS = [
  {
    id: "hardware",
    label: "Edge",
    href: "https://carboniq-edge.vercel.app/co2-edge",
    localHref: "/co2-edge",
    badge: "EDGE",
  },
  {
    id: "circular",
    label: "Circular",
    href: "https://eco-cycle-app-iota.vercel.app/backlog",
    localHref: "/backlog",
    badge: "ECO",
  },
  {
    id: "mobility",
    label: "Mobility",
    href: "https://carbon-iq-app.vercel.app/dvla-check",
    localHref: "/dvla-check",
    badge: "MOVE",
  },
];

const ACTIVE_MODULE = "circular";

export default function Co2EdgeShell({
  moduleTitle,
  moduleSubtitle,
  children,
}: Co2EdgeShellProps) {
  return (
    <div className="edge-app-shell min-h-screen flex flex-col">
      {/* Fluent 2 Breadcrumb Sub-Header */}
      <div className="border-b border-[#E0E0E0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[#616161]">
            <Link href="/" className="font-medium text-[#0F6CBD] hover:underline"><span className="inline-flex items-center gap-1.5"><SuiteIcon name="mrv-verified" size={15} tone="cyan" /><span>Home</span></span></Link>
            <span>/</span>
            <span className="font-semibold text-[#242424]">{moduleTitle}</span>
            <span className="hidden text-[#707070] sm:inline">&middot; {moduleSubtitle}</span>
          </div>
          <span className="rounded-full bg-[#F5F5F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#616161]">
            Act 987 Non-Custodial &middot; Act 843 Zero-PII
          </span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:pb-12">
        {children}
      </main>

      {/* MTN MoMo Mobile Bottom Dock */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D1D1D1] bg-white/95 backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md grid-cols-4 px-2 py-1.5">
          <Link
            href="/"
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold text-[#616161]"
          >
            <span className="flex h-7 w-10 items-center justify-center rounded-full">
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
              </svg>
            </span>
            Home
          </Link>
          {SUITE_APPS.map((app) => {
            const active = app.id === ACTIVE_MODULE;
            return (
              <a
                key={app.id}
                href={active ? app.localHref : app.href}
                className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-semibold ${
                  active ? "text-[#004F71]" : "text-[#616161]"
                }`}
              >
                <span
                  className={`flex h-7 w-10 items-center justify-center rounded-full text-[10px] font-bold ${
                    active ? "bg-[#FFCC05] text-[#003654]" : "bg-[#F5F5F5] text-[#616161]"
                  }`}
                >
                  {app.badge}
                </span>
                <span className="inline-flex items-center gap-2">{renderShellNavIcon(app)}<span>{app.label}</span></span>
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}