"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home } from "lucide-react";
import { SuiteIcon } from "./SuiteIcons";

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
  { href: "/", label: "Home", tooltip: "EcoCycle overview", icon: Home },
  { href: "/scan", label: "Scan", tooltip: "AI waste & GRA bottle scanner", icon: WasteScanSuiteIcon },
  { href: "/walk-by", label: "Walk-By", tooltip: "Campus packaging & air audit", icon: WalkBySuiteIcon },
  { href: "/collector", label: "Pickups", tooltip: "Collector feed & dispatch", icon: CollectorSuiteIcon },
  { href: "/hub", label: "Hub", tooltip: "Weighbridge verification", icon: HubSuiteIcon },
  { href: "/dashboard", label: "Impact", tooltip: "Zone recovery stats", icon: ImpactSuiteIcon },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F2] text-[#111317]">
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 pt-4 pb-24 md:pb-10">
        {children}
      </main>

      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-[#D6D3CD] bg-white/95 backdrop-blur-md md:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-6 px-1 pt-1.5 pb-1">
          {NAV_ITEMS.map(({ href, label, tooltip, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                title={tooltip}
                aria-label={`${label}: ${tooltip}`}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                  active ? "text-[#111317]" : "text-[#57534E] hover:text-[#111317]"
                }`}
              >
                <span
                  className={`flex h-7 w-9 items-center justify-center rounded-lg transition ${
                    active ? "bg-[#111317] text-amber-400" : "bg-transparent"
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