"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import "../styles/co2-edge-fluent.css";

interface Co2EdgeShellProps {
  moduleTitle: string;
  moduleSubtitle: string;
  children: React.ReactNode;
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

export default function Co2EdgeShell({
  moduleTitle,
  moduleSubtitle,
  children,
}: Co2EdgeShellProps) {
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
    <div className="edge-app-shell min-h-screen flex flex-col">
      {/* Microsoft 365-Style Top Suite Header */}
      <header className="sticky top-0 z-50 h-14 border-b border-white/10 bg-[#003654] text-white shadow-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            {/* 9-Dot Microsoft Waffle App Launcher */}
            <div className="relative">
              <button
                type="button"
                aria-label="Open CO2 E.D.G.E. App Switcher"
                aria-expanded={launcherOpen}
                onClick={() => setLauncherOpen((v) => !v)}
                className="flex h-9 w-9 items-center justify-center rounded-md text-white/90 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#FFCC05]"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <circle cx="4" cy="4" r="1.6" />
                  <circle cx="10" cy="4" r="1.6" />
                  <circle cx="16" cy="4" r="1.6" />
                  <circle cx="4" cy="10" r="1.6" />
                  <circle cx="10" cy="10" r="1.6" />
                  <circle cx="16" cy="10" r="1.6" />
                  <circle cx="4" cy="16" r="1.6" />
                  <circle cx="10" cy="16" r="1.6" />
                  <circle cx="16" cy="16" r="1.6" />
                </svg>
              </button>

              {launcherOpen && (
                <div className="absolute left-0 mt-2 w-72 rounded-xl border border-[#D1D1D1] bg-white p-2 text-[#242424] shadow-xl">
                  <div className="border-b border-[#E0E0E0] px-2.5 py-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                      CO2 E.D.G.E. Suite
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
                            <p className="text-sm font-semibold text-[#242424]">{app.name}</p>
                            <p className="text-xs text-[#616161]">{app.desc}</p>
                          </div>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#FFCC05] text-xs font-extrabold text-[#003654]">
                C2
              </span>
              <div className="leading-tight">
                <span className="block text-sm font-bold tracking-tight text-white">
                  CO2 E.D.G.E.
                </span>
                <span className="hidden text-[11px] text-[#CCDCE3] sm:block">
                  {moduleTitle}
                </span>
              </div>
            </Link>
          </div>

          {/* Desktop Suite Links */}
          <nav className="hidden items-center gap-1 md:flex">
            {SUITE_APPS.map((app) => {
              const active = app.id === ACTIVE_MODULE;
              return (
                <a
                  key={app.id}
                  href={active ? app.localHref : app.href}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-white/15 text-[#FFCC05]"
                      : "text-white/85 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {app.name}
                </a>
              );
            })}
          </nav>

          {/* Right Status Pill */}
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isOnline
                  ? "bg-white/15 text-white"
                  : "bg-[#FFCC05] text-[#003654]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  isOnline ? "bg-[#6CCB5F]" : "bg-[#C50F1F]"
                }`}
              />
              {isOnline ? "Online" : "Offline Queue"}
            </span>
          </div>
        </div>
      </header>

      {/* Sub-header breadcrumb strip */}
      <div className="border-b border-[#E0E0E0] bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs text-[#616161]">
            <Link href="/" className="font-medium text-[#0F6CBD] hover:underline">
              Home
            </Link>
            <span>/</span>
            <span className="font-semibold text-[#242424]">{moduleTitle}</span>
            <span className="hidden text-[#707070] sm:inline">&middot; {moduleSubtitle}</span>
          </div>
          <span className="rounded-full bg-[#F5F5F5] px-2.5 py-0.5 text-[11px] font-semibold text-[#616161]">
            Act 987 Non-Custodial &middot; Act 843 Zero-PII
          </span>
        </div>
      </div>

      {/* Main Workspace Container */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:pb-12">
        {children}
      </main>

      {/* MTN MoMo-Style Fixed Mobile Bottom Navigation Bar */}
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
                {app.id === "hardware" ? "Edge" : app.id === "circular" ? "Circular" : "Mobility"}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}