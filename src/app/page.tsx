import Link from 'next/link';
import {
  ScanLine,
  Truck,
  Scale,
  BarChart3,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from 'lucide-react';

const WORKFLOWS = [
  {
    step: '01',
    href: '/scan',
    title: 'Household & Auditor Scanner',
    subtitle: 'AI 11-Class Vision + Post-Styrofoam Tags',
    description:
      'Snap recyclables or takeaway packs, verify glossy bowls via melamine disambiguation, and list loads for roaming collectors.',
    badge: 'Gemini Vision',
    icon: ScanLine,
  },
  {
    step: '02',
    href: '/collector',
    title: 'Roaming Collector Manifest',
    subtitle: 'Weight-First Route Batching',
    description:
      'Group gate-confirmed household pickups by material stream—keeping plastics separate from EU CBAM scrap metals.',
    badge: 'Stage 1 Gate Lock',
    icon: Truck,
  },
  {
    step: '03',
    href: '/hub',
    title: 'Hub Weighbridge Lock',
    subtitle: 'Two-Stage Anti-Fraud Verification',
    description:
      'Confirm bulk delivered weight on the hub scale with automatic ±15% mass-balance enforcement before unlocking credits.',
    badge: 'Stage 2 Scale Lock',
    icon: Scale,
  },
  {
    step: '04',
    href: '/dashboard',
    title: 'Impact & Policy Dashboard',
    subtitle: 'PII-Free EPA & CBAM Pre-Audit Views',
    description:
      'Inspect district post-Styrofoam substitution mix, verified hub tonnage, and humidity-calibrated PM2.5 baselines.',
    badge: 'PII-Free Analytics',
    icon: BarChart3,
  },
];

export default function HomePage() {
  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-[#193B33] p-6 text-white shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#AEEDCB]/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-48 w-48 rounded-full bg-[#306D52]/40 blur-3xl" />

        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#AEEDCB]/15 px-3 py-1 text-xs font-semibold tracking-wide text-[#AEEDCB] ring-1 ring-[#AEEDCB]/30">
            <Sparkles className="h-3.5 w-3.5" />
            ACCRA PILOT • POST-EPS &amp; CBAM TRACEABILITY
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Turning Waste Into <span className="text-[#AEEDCB]">Worth.</span>
          </h1>

          <p className="text-sm leading-relaxed text-white/80 sm:text-base">
            Connect households, roaming collectors, and scrap weighbridges on
            one offline-ready event spine—with AI material sorting and
            tamper-resistant batch verification.
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 rounded-xl bg-[#AEEDCB] px-5 py-3 text-sm font-bold text-[#193B33] shadow-sm transition hover:bg-white"
            >
              <ScanLine className="h-4 w-4" />
              Launch AI Scanner
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <BarChart3 className="h-4 w-4" />
              View Live Impact
            </Link>
          </div>
        </div>
      </section>

      {/* System Pillars */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-4">
        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#306D52]">
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
            <span>11 Classes</span>
          </div>
          <p className="mt-1 text-[11px] text-[#5C6B65] sm:text-xs">
            Plastics, post-EPS packs &amp; metals
          </p>
        </div>

        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#306D52]">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>Offline Queue</span>
          </div>
          <p className="mt-1 text-[11px] text-[#5C6B65] sm:text-xs">
            Local IndexedDB + deterministic sync
          </p>
        </div>

        <div className="rounded-2xl border border-[#D3DBD6] bg-white p-3.5 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#306D52]">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            <span>±15% Lock</span>
          </div>
          <p className="mt-1 text-[11px] text-[#5C6B65] sm:text-xs">
            Two-stage gate &amp; hub weighbridge
          </p>
        </div>
      </section>

      {/* Role Launcher Grid */}
      <section className="space-y-3">
        <div className="flex items-end justify-between px-1">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#306D52]">
              Field Workflows
            </p>
            <h2 className="text-lg font-bold text-[#193B33]">
              Choose Your Role Workspace
            </h2>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {WORKFLOWS.map(
            ({ step, href, title, subtitle, description, badge, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className="group relative flex flex-col justify-between rounded-2xl border border-[#D3DBD6] bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#306D52] hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#193B33] text-[#AEEDCB] transition group-hover:bg-[#306D52]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="rounded-full bg-[#F4F7F5] px-2.5 py-1 text-[11px] font-semibold text-[#306D52] ring-1 ring-[#D3DBD6]">
                      {badge}
                    </span>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#306D52]">
                      {step} • {subtitle}
                    </p>
                    <h3 className="mt-0.5 text-base font-bold text-[#193B33] group-hover:text-[#306D52]">
                      {title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5C6B65]">
                      {description}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-1 text-xs font-bold text-[#306D52]">
                  <span>Open workspace</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            )
          )}
        </div>
      </section>
    </div>
  );
}
