'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ScanLine,
  QrCode,
  Truck,
  Scale,
  BarChart3,
  LogIn,
  Wifi,
  WifiOff,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/scan', label: 'Scan', icon: ScanLine },
  { href: '/walk-by', label: 'Walk-By', icon: QrCode },
  { href: '/collector', label: 'Collector', icon: Truck },
  { href: '/hub', label: 'Hub', icon: Scale },
  { href: '/dashboard', label: 'Impact', icon: BarChart3 },
];

function EcoCycleLogoMark() {
  return (
    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#AEEDCB] text-[#193B33] shadow-sm ring-1 ring-white/20">
      <svg viewBox="0 0 28 28" className="h-5 w-5" fill="none" aria-hidden="true">
        <circle cx="14" cy="14" r="9.5" stroke="#193B33" strokeWidth="2.1" strokeDasharray="44 14" />
        <path d="M19.5 6.8L22.6 9.5L18.8 11.4" stroke="#193B33" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M14 19.5C14 14.4 17.2 11.2 21 10.8C20.5 15.2 17.8 18.8 14 19.5Z" fill="#306D52" />
        <path d="M10.5 14.5H17.5" stroke="#193B33" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

function CarbonIqSwitchMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
      <path d="M4.5 13.5H19.5C19.5 17.4 16.3 19.8 12 19.8C7.7 19.8 4.5 17.4 4.5 13.5Z" fill="#FAF6EF" />
      <path d="M7.5 16H16.5" stroke="#A64226" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M12 12.2C12 8.2 14.6 5.6 18.5 5.2C18 8.8 15.6 11.5 12 12.2Z" fill="#AEEDCB" />
    </svg>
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
    <div className="min-h-screen flex flex-col bg-[#F4F7F5] text-[#132A24]">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#193B33] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <EcoCycleLogoMark />
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">
                EcoCycle
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-[#AEEDCB]">
                Field OS &middot; CBAM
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
                  className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium whitespace-nowrap transition ${
                    active
                      ? 'bg-[#306D52] text-white shadow-inner'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://carbon-iq-app.vercel.app"
              target="_blank"
              rel="noreferrer"
              title="Switch to CarbonIQ (Accra V2V Green Supply & Craftware)"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A64226] hover:bg-[#8E361E] border border-[#F0B8A4]/50 pl-2 pr-3 py-1 text-[11px] font-bold text-[#FAF6EF] whitespace-nowrap transition shadow-xs"
            >
              <CarbonIqSwitchMark />
              <span>CarbonIQ</span>
              <span aria-hidden="true">&rarr;</span>
            </a>

            <span
              className={`hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                isOnline
                  ? 'bg-[#306D52]/80 text-[#AEEDCB]'
                  : 'bg-amber-500/20 text-amber-200'
              }`}
            >
              {isOnline ? (
                <>
                  <Wifi className="h-3 w-3" />
                  Live
                </>
              ) : (
                <>
                  <WifiOff className="h-3 w-3" />
                  Offline
                </>
              )}
            </span>

            <Link
              href="/login"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                pathname === '/login'
                  ? 'border-[#AEEDCB] bg-[#AEEDCB] text-[#193B33]'
                  : 'border-white/20 bg-white/10 text-white hover:bg-white/20'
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

      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D3DBD6] bg-white/95 backdrop-blur-md md:hidden pb-safe">
        <div className="mx-auto grid max-w-md grid-cols-6 px-1 pt-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[10px] font-semibold transition ${
                  active
                    ? 'text-[#193B33]'
                    : 'text-[#5C6B65] hover:text-[#306D52]'
                }`}
              >
                <span
                  className={`flex h-7 w-9 items-center justify-center rounded-full transition ${
                    active ? 'bg-[#AEEDCB] text-[#193B33]' : 'bg-transparent'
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