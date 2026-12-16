'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  ScanLine,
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
  { href: '/collector', label: 'Collector', icon: Truck },
  { href: '/hub', label: 'Hub', icon: Scale },
  { href: '/dashboard', label: 'Impact', icon: BarChart3 },
];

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
      {/* Top Brand Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#193B33] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#AEEDCB] text-[#193B33] shadow-sm">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5" />
                <path d="M11 19h8.2a1.8 1.8 0 0 0 1.55-.89 1.79 1.79 0 0 0 0-1.79l-1.35-2.32" />
                <path d="m14 16-3 3 3 3" />
                <path d="M8.293 13.596 7.196 9.5 3.1 10.598" />
                <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843" />
                <path d="m13.378 9.633 4.096 1.098 1.097-4.096" />
              </svg>
            </span>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight">
                EcoCycle
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-[#AEEDCB]">
                Field OS &middot; CBAM
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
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

          {/* Sister App Switcher + Status Pill + Login */}
          <div className="flex items-center gap-2 shrink-0">
            <a
              href="https://carbon-iq-app.vercel.app"
              target="_blank"
              rel="noreferrer"
              title="Switch to CarbonIQ (Accra V2V Green Supply & Craftware)"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#A64226] hover:bg-[#8E361E] border border-[#E5B8A8]/40 pl-1.5 pr-2.5 py-1 text-[11px] font-bold text-[#FAF6EF] whitespace-nowrap transition shadow-xs"
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
                <path d="M4 13H20C20 17.5 16.5 20 12 20C7.5 20 4 17.5 4 13Z" fill="#FAF6EF" />
                <path d="M12 12C12 7.5 15 5 19 4.5C18.5 8.5 16 11.2 12 12Z" fill="#AEEDCB" />
              </svg>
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

      {/* Main Content Area */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-5 pb-24 md:pb-10">
        {children}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D3DBD6] bg-white/95 backdrop-blur-md md:hidden pb-safe">
        <div className="mx-auto grid max-w-md grid-cols-5 px-2 pt-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? 'text-[#193B33]'
                    : 'text-[#5C6B65] hover:text-[#306D52]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition ${
                    active ? 'bg-[#AEEDCB] text-[#193B33]' : 'bg-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
