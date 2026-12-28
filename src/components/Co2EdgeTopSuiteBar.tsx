"use client";

import { SuiteIcon } from "./SuiteIcons";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import "../styles/co2-edge-fluent.css";
import Co2EdgeLogo, { Co2TextMark } from "./Co2EdgeLogo";

function renderSuiteAppIcon(id: string) {
  if (id === "hardware") return <SuiteIcon name="edge-hardware" size={16} tone="cyan" />;
  if (id === "circular") return <SuiteIcon name="waste-scan" size={16} tone="cyan" />;
  return <SuiteIcon name="dvla-chassis" size={16} tone="gold" />;
}

const SUITE_APPS = [
  {
    id: "hardware",
    name: "Hardware & Water",
    desc: "CH-02 Grill Kiosk & CH-06 Home Water MRV",
    href: "https://carboniq-edge.vercel.app/co2-edge",
    localHref: "/co2-edge",
    badge: "EDGE",
  },
  {
    id: "circular",
    name: "Circular & Scanner",
    desc: "Offline Symbol Backlog, UG Demand & rPET",
    href: "https://eco-cycle-app-iota.vercel.app/backlog",
    localHref: "/backlog",
    badge: "ECO",
  },
  {
    id: "mobility",
    name: "Mobility & DVLA",
    desc: "Accra Supply, EV Triage & 2027 VIN Check",
    href: "https://carbon-iq-app.vercel.app/dvla-check",
    localHref: "/dvla-check",
    badge: "MOVE",
  },
];

const ACTIVE_MODULE = "circular";
const MODULE_LABEL = "Circular Field OS";

export default function Co2EdgeTopSuiteBar() {
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  return (
    <div
      className="relative z-50 h-12 border-b border-white/10 bg-[#003654] text-white shadow-sm"
      style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", sans-serif' }}
    >
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
        <div className="flex items-center gap-2.5">
          {/* Microsoft 365 9-Dot Waffle App Switcher */}
          <div className="relative">
            <button
              type="button"
              aria-label="Open CO2 E.D.G.E. App Switcher"
              aria-expanded={launcherOpen}
              onClick={() => setLauncherOpen((v) => !v)}
              className="flex h-8 w-8 items-center justify-center rounded-md text-white/90 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#FFCC05]"
            >
              <SuiteIcon name="suite-switcher" size={18} tone="gold" />
            </button>

            {launcherOpen && (
              <div className="absolute left-0 mt-2 w-72 rounded-xl border border-[#D1D1D1] bg-white p-2 text-[#242424] shadow-xl">
                <div className="border-b border-[#E0E0E0] px-2.5 py-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                    <Co2TextMark /> Suite
                  </p>
                  <p className="text-xs text-[#616161]">
                    Environmental Data, Governance &amp; Edge
                  </p>
                </div>
                <div className="mt-1 space-y-1">
                  {SUITE_APPS.map((app) => {
                    const isCurrent = app.id === ACTIVE_MODULE;
                    return (
                      <a
                        key={app.id}
                        href={isCurrent ? app.localHref : app.href}
                        onClick={() => setLauncherOpen(false)}
                        className={`flex items-start gap-3 rounded-lg p-2.5 transition ${
                          isCurrent ? "bg-[#EBF3FC] ring-1 ring-[#0F6CBD]/30" : "hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#004F71] text-[10px] font-bold text-[#FFCC05]">
                          {app.badge}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#242424]"><span className="inline-flex items-center gap-1.5">{renderSuiteAppIcon(app.id)}<span>{app.name}</span></span></p>
                          <p className="text-xs text-[#616161]">{app.desc}</p>
                        </div>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded bg-[#FFCC05] text-[11px] font-extrabold text-[#003654]">
              C2
            </span>
            <span className="text-sm font-bold tracking-tight text-white"><Co2EdgeLogo size="compact" /></span>
            <span className="hidden border-l border-white/20 pl-2 text-xs text-[#CCDCE3] sm:inline">
              {MODULE_LABEL}
            </span>
          </Link>
        </div>

        <nav className="hidden items-center gap-1 md:flex">
          {SUITE_APPS.map((app) => {
            const active = app.id === ACTIVE_MODULE;
            return (
              <a
                key={app.id}
                href={active ? app.localHref : app.href}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  active
                    ? "bg-white/15 text-[#FFCC05]"
                    : "text-white/85 hover:bg-white/10 hover:text-white"
                }`}
              ><span className="inline-flex items-center gap-1.5">{renderSuiteAppIcon(app.id)}<span>{app.name}</span></span></a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              isOnline ? "bg-white/15 text-white" : "bg-[#FFCC05] text-[#003654]"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isOnline ? "bg-[#6CCB5F]" : "bg-[#C50F1F]"
              }`}
            />
            {isOnline ? "Online" : "Offline"}
          </span>
        </div>
      </div>
    </div>
  );
}