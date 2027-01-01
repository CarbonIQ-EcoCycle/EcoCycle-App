"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, LogIn } from "lucide-react";
import { SuiteIcon } from "./SuiteIcons";
import { Co2TextMark } from "./Co2EdgeLogo";
import { EcoCycleLogoMark, SuiteAppLogo } from "./SuiteBrandLogos";
import "../styles/co2-edge-fluent.css";

function renderSuiteAppIcon(id: string) {
  if (id === "hardware") return <SuiteIcon name="edge-hardware" size={16} tone="cyan" />;
  if (id === "circular") return <SuiteIcon name="waste-scan" size={16} tone="cyan" />;
  return <SuiteIcon name="clean-supply" size={16} tone="gold" />;
}

const SUITE_APPS = [
  {
    id: "circular",
    name: "EcoCycle",
    desc: "Waste scanner & symbol guide",
    href: "https://eco-cycle-app-iota.vercel.app/backlog",
    localHref: "/backlog",
    badge: "ECO",
  },
  {
    id: "mobility",
    name: "CarbonIQ",
    desc: "Clean supply, impact & VIN",
    href: "https://carbon-iq-app.vercel.app/",
    localHref: "/",
    badge: "CIQ",
  },
  {
    id: "hardware",
    name: "Edge",
    desc: "Air & water sensors",
    href: "https://carboniq-edge.vercel.app/co2-edge",
    localHref: "/co2-edge",
    badge: "EDGE",
  },
];

const ACTIVE_MODULE = "circular";

const WasteScanIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <SuiteIcon name="waste-scan" size={16} tone="cyan" className={className} />
);
const WalkByIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <SuiteIcon name="air-sensor" size={16} tone="ochre" className={className} />
);
const CollectorIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <SuiteIcon name="collector-route" size={16} tone="ochre" className={className} />
);
const HubIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <SuiteIcon name="weighbridge-lock" size={16} tone="cyan" className={className} />
);
const ImpactIcon = ({ className = "h-3.5 w-3.5" }: { className?: string }) => (
  <SuiteIcon name="mrv-verified" size={16} tone="gold" className={className} />
);

const DESKTOP_NAV = [
  { href: "/", label: "Home", tooltip: "EcoCycle overview & quick actions", icon: Home },
  { href: "/scan", label: "Scan", tooltip: "AI waste & GRA bottle scanner", icon: WasteScanIcon },
  { href: "/walk-by", label: "Walk-By", tooltip: "Campus packaging & air audit", icon: WalkByIcon },
  { href: "/collector", label: "Pickups", tooltip: "Collector feed & Stage-1 dispatch", icon: CollectorIcon },
  { href: "/hub", label: "Hub", tooltip: "Weighbridge & Stage-2 lock", icon: HubIcon },
  { href: "/dashboard", label: "Impact", tooltip: "Zone recovery & impact stats", icon: ImpactIcon },
];

export default function Co2EdgeTopSuiteBar() {
  const pathname = usePathname();
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const on = () => setIsOnline(true);
    const off = () => setIsOnline(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLauncherOpen(false);
        setHelpOpen(false);
      }
    };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header
      className="sticky top-0 z-50 h-12 border-b border-white/10 bg-[#003654] text-white shadow-sm"
      style={{ fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Inter", sans-serif' }}
    >
      <div aria-hidden="true" data-kente-hairline="1" className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[2px]" style={{ background: "linear-gradient(90deg, #FFCC05 0%, #FFCC05 26%, #D97706 26%, #D97706 50%, #06B6D4 50%, #06B6D4 80%, #C50F1F 80%, #C50F1F 92%, #FFCC05 92%, #FFCC05 100%)" }} />
      {(launcherOpen || helpOpen) && (
        <div
          className="fixed inset-0 z-40"
          aria-hidden="true"
          onClick={() => {
            setLauncherOpen(false);
            setHelpOpen(false);
          }}
        />
      )}

      <div className="relative z-50 mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
        <div className="flex items-center gap-2 min-w-0">
          {/* 9-Dot App Switcher */}
          <div className="relative">
            <button
              type="button"
              aria-label="Switch app"
              title="Switch CO2 E.D.G.E. app"
              aria-expanded={launcherOpen}
              onClick={() => {
                setHelpOpen(false);
                setLauncherOpen((v) => !v);
              }}
              className="flex h-8 w-8 items-center justify-center rounded-md text-white/90 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-[#FFCC05]"
            >
              <SuiteIcon name="suite-switcher" size={18} tone="gold" />
            </button>

            {launcherOpen && (
              <div className="absolute left-0 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-[#D1D1D1] bg-white p-2 text-[#242424] shadow-xl z-50">
                <div className="border-b border-[#E0E0E0] px-2.5 py-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#616161]">
                    <Co2TextMark /> Apps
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
                        className={`flex items-center gap-2.5 rounded-lg p-2 transition ${
                          isCurrent ? "bg-[#EBF3FC] ring-1 ring-[#0F6CBD]/30" : "hover:bg-[#F5F5F5]"
                        }`}
                      >
                        <SuiteAppLogo app={app.id} className="h-8 w-8 shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#242424]">
                            {app.name}
                          </p>
                          <p className="text-[11px] text-[#616161] truncate">{app.desc}</p>
                        </div>
                      </a>
                    );
                  })}
                  <div className="mt-2 border-t border-slate-100 pt-2">
                    <a
                      href="https://carbon-iq-app.vercel.app/suite"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setLauncherOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-xs font-semibold text-[#003654] hover:bg-slate-50"
                    >
                      <span>Explore all apps</span>
                      <span aria-hidden="true">&rarr;</span>
                    </a>
                  </div>
                </div>
              </div>
            )}
          </div>

          <Link href="/" className="flex items-center gap-2 shrink-0" aria-label="EcoCycle Home">
            <EcoCycleLogoMark className="h-8 w-8 shrink-0" />
            <span className="text-sm font-extrabold tracking-tight text-white">EcoCycle</span>
          </Link>
        </div>

        {/* Desktop 1-word Nav with Instant Hover Tooltips */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {DESKTOP_NAV.map(({ href, label, tooltip, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                title={tooltip}
                aria-label={`${label}: ${tooltip}`}
                className={`group relative flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold whitespace-nowrap transition ${
                  active
                    ? "bg-white/15 text-[#FFCC05]"
                    : "text-white/80 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                <span
                  role="tooltip"
                  className="pointer-events-none hidden sm:block absolute left-1/2 top-full z-50 mt-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#111317] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg ring-1 ring-white/15 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {tooltip}
                </span>
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            title={isOnline ? "Online" : "Offline queue active"}
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
              isOnline ? "bg-white/10 text-white" : "bg-[#FFCC05] text-[#003654]"
            }`}
          >
            <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-[#6CCB5F]" : "bg-[#C50F1F]"}`} />
            <span className="hidden sm:inline">{isOnline ? "Online" : "Offline"}</span>
          </span>

          <Link
            href="/login"
            title="Sign in to EcoCycle"
            aria-label="Sign in to EcoCycle"
            className={`group relative inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition ${
              pathname === "/login"
                ? "border-[#FFCC05] bg-[#FFCC05] text-[#003654]"
                : "border-white/20 bg-white/10 text-white hover:bg-white/20"
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">Sign In</span>
            <span
              role="tooltip"
              className="pointer-events-none hidden sm:block absolute right-0 top-full z-50 mt-2 whitespace-nowrap rounded-lg bg-[#111317] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-lg ring-1 ring-white/15 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              Sign in to sync batches
            </span>
          </Link>

          {/* Collapsible "?" Guide + Extra Tools (Symbol Backlog, Clean Gold) */}
          <div className="relative">
            <button
              type="button"
              aria-label="Quick guide"
              title="Quick guide & more tools"
              aria-expanded={helpOpen}
              onClick={() => {
                setLauncherOpen(false);
                setHelpOpen((v) => !v);
              }}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xs font-bold text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#FFCC05]"
            >
              ?
            </button>

            {helpOpen && (
              <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-[#D1D1D1] bg-white p-3.5 text-[#242424] shadow-xl z-50">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                  <p className="text-xs font-bold text-[#111317]">Quick Guide</p>
                  <button
                    type="button"
                    onClick={() => setHelpOpen(false)}
                    className="text-xs font-semibold text-[#616161] hover:text-[#111317]"
                  >
                    Close
                  </button>
                </div>
                <ul className="mt-2.5 space-y-2 text-xs text-[#374151]">
                  <li>
                    <strong className="text-[#111317]">Scan:</strong> Classify plastics, glass, or scrap offline.
                  </li>
                  <li>
                    <strong className="text-[#111317]">Pickups &amp; Hub:</strong> Dispatch collectors and lock weighbridge weights.
                  </li>
                  <li>
                    <strong className="text-[#111317]">Walk-By &amp; Impact:</strong> Log campus audits and view zone recovery.
                  </li>
                </ul>
                <div className="mt-3 grid grid-cols-2 gap-1.5 border-t border-[#E5E7EB] pt-2.5">
                  <Link
                    href="/backlog"
                    onClick={() => setHelpOpen(false)}
                    className="rounded-lg bg-[#F5F5F5] px-2.5 py-1.5 text-center text-[11px] font-bold text-[#111317] hover:bg-[#E5E7EB]"
                  >
                    Symbol Guide
                  </Link>
                  <Link
                    href="/gold"
                    onClick={() => setHelpOpen(false)}
                    className="rounded-lg bg-amber-50 px-2.5 py-1.5 text-center text-[11px] font-bold text-amber-800 hover:bg-amber-100"
                  >
                    Clean Gold
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}