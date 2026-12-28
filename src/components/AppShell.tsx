'use client';

import { SuiteIcon } from "./SuiteIcons";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Scale,
  LogIn,
  Wifi,
  WifiOff,
} from "lucide-react";

const WasteScanSuiteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <SuiteIcon name="waste-scan" size={18} tone="cyan" className={className} />
);
const WalkBySuiteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <SuiteIcon name="air-sensor" size={18} tone="ochre" className={className} />
);
const CollectorSuiteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <SuiteIcon name="collector-route" size={18} tone="ochre" className={className} />
);
const HubSuiteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <SuiteIcon name="weighbridge-lock" size={18} tone="steel" className={className} />
);
const ImpactSuiteIcon = ({ className = "h-4 w-4" }: { className?: string }) => (
  <SuiteIcon name="mrv-verified" size={18} tone="steel" className={className} />
);

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/scan', label: 'Scan', icon: WasteScanSuiteIcon },
  { href: '/walk-by', label: 'Walk-By', icon: WalkBySuiteIcon },
  { href: '/collector', label: 'Collector', icon: CollectorSuiteIcon },
  { href: '/hub', label: 'Hub', icon: HubSuiteIcon },
  { href: '/dashboard', label: 'Impact', icon: ImpactSuiteIcon },
];

function EcoCycleLogoMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D97706] text-[#111317] shadow-sm ring-1 ring-white/15">
      <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" stroke="#111317" strokeWidth="2.3" strokeDasharray="44 14" />
        <path d="M19.5 6.8L22.6 9.5L18.8 11.4" stroke="#111317" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="10.5" y="10.5" width="7" height="7" rx="1.5" stroke="#111317" strokeWidth="2" />
      </svg>
    </span>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#111317]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#111317] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <EcoCycleLogoMark />
            <div className="leading-tight">
              <span className="block text-base font-extrabold tracking-tight">EcoCycle</span>
              <span className="block font-mono text-[10px] font-semibold uppercase tracking-widest text-amber-400">
                Field OS &middot; EPR &amp; CBAM
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-semibold whitespace-nowrap transition ${
                    active
                      ? 'bg-[#D97706] text-[#111317]'
                      : 'text-stone-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/gold"
              title="Ghana GF-GAM: Galamsey-Free Jewellery & Bench Mass-Balance"
              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/50 bg-amber-500/15 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 whitespace-nowrap transition"
            >
              <span>Clean Gold</span>
            </Link>

            <a
              href="https://carboniq-edge.vercel.app"
              target="_blank"
              rel="noreferrer"
              title="Open CarbonIQ Edge (Smoke, Cooling & HX711 Scale Console)"
              className="hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] font-bold text-stone-200 hover:border-amber-400 hover:text-white transition"
            >
              <SuiteIcon name="edge-hardware" size={15} tone="cyan" />
              <span>Edge</span>
            </a>

            <a
              href="https://carbon-iq-app.vercel.app"
              target="_blank"
              rel="noreferrer"
              title="Switch to CarbonIQ (Accra V2V Supply, Briquettes & Craftware)"
              className="inline-flex items-center gap-1 rounded-lg bg-[#A64226] hover:bg-[#8E361E] border border-orange-300/30 px-2.5 py-1 text-[11px] font-bold text-white whitespace-nowrap transition"
            >
              <span>CarbonIQ</span>
              <span aria-hidden="true">&rarr;</span>
            </a>

            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-[11px] font-bold ${
                isOnline
                  ? 'border-sky-500/40 bg-sky-500/10 text-sky-300'
                  : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? 'LIVE' : 'OFFLINE'}
            </span>

            <Link
              href="/login"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition ${
                pathname === '/login'
                  ? 'border-amber-400 bg-amber-400 text-[#111317]'
                  : 'border-stone-700 bg-stone-900 text-white hover:border-stone-500'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign In</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:pb-10">
        {children}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D6D3CD] bg-[#FFFFFF]/95 backdrop-blur-md md:hidden pb-safe">
        <div className="mx-auto grid max-w-md grid-cols-6 px-1 pt-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-bold transition ${
                  active ? 'text-[#111317]' : 'text-[#57534E] hover:text-[#111317]'
                }`}
              >
                <span
                  className={`flex h-7 w-9 items-center justify-center rounded-lg transition ${
                    active ? 'bg-[#111317] text-amber-400' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}