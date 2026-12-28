"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Layers,
  ShieldAlert,
} from "lucide-react";

type BacklogTrack = "ALL" | "ROUTE_FIX" | "DATA_MRV" | "HARDWARE" | "COMPLIANCE";
type BacklogStatus = "SHIPPED" | "IN_PROGRESS" | "PLANNED";

interface BacklogItem {
  id: string;
  title: string;
  track: Exclude<BacklogTrack, "ALL">;
  status: BacklogStatus;
  summary: string;
  ownerNote: string;
}

const BACKLOG_ITEMS: BacklogItem[] = [
  {
    id: "CIQ-BACKLOG-01",
    title: "Restore /backlog route and link hygiene",
    track: "ROUTE_FIX",
    status: "IN_PROGRESS",
    summary:
      "Add App Router page at src/app/backlog/page.tsx and remove malformed markdown URLs from navigation links.",
    ownerNote: "Eliminates 404 on eco-cycle-app-iota.vercel.app/backlog.",
  },
  {
    id: "CIQ-BACKLOG-02",
    title: "Verify /scan, /login, /collector, /hub, and /dashboard",
    track: "ROUTE_FIX",
    status: "SHIPPED",
    summary:
      "Confirm live App Router handlers, /api/classify Gemini Vision fallback, and Supabase RLS role gating.",
    ownerNote: "Test with hard refresh (Ctrl + Shift + R) after deploy.",
  },
  {
    id: "CIQ-BACKLOG-03",
    title: "Stage-1 gate and Stage-2 weighbridge mass balance",
    track: "DATA_MRV",
    status: "IN_PROGRESS",
    summary:
      "Enforce batch stream separation between domestic plastics and CBAM scrap metals with +/-15% tolerance.",
    ownerNote: "Requires server-side RPC confirmation before lock.",
  },
  {
    id: "CIQ-BACKLOG-04",
    title: "UG Legon 5-zone post-Styrofoam baseline scans",
    track: "DATA_MRV",
    status: "PLANNED",
    summary:
      "Collect PII-free packaging substitution logs and export CSV snapshots for campus and EPA review.",
    ownerNote: "Keep domestic EPR records isolated from CBAM exports.",
  },
  {
    id: "CIQ-BACKLOG-05",
    title: "Stationary PM2.5 and RH co-location calibration",
    track: "HARDWARE",
    status: "PLANNED",
    summary:
      "Run 48 to 72 hour co-location checks against reference data before claiming calibrated air metrics.",
    ownerNote: "Flag uncalibrated edge frames explicitly in UI.",
  },
  {
    id: "CIQ-BACKLOG-06",
    title: "Resolve Supabase Security Advisor view alerts",
    track: "COMPLIANCE",
    status: "IN_PROGRESS",
    summary:
      "Audit anon SELECT grants and security_invoker settings on public.v_* views without breaking dashboards.",
    ownerNote: "Keep raw PII tables locked behind RLS.",
  },
];

function statusStyle(status: BacklogStatus): string {
  if (status === "SHIPPED") {
    return "bg-[#AEEDCB] text-[#193B33]";
  }
  if (status === "IN_PROGRESS") {
    return "bg-amber-100 text-amber-900";
  }
  return "bg-[#F4F7F5] text-[#193B33] ring-1 ring-[#D3DBD6]";
}

export default function BacklogPage() {
  const [track, setTrack] = useState<BacklogTrack>("ALL");

  const filtered = useMemo(() => {
    if (track === "ALL") return BACKLOG_ITEMS;
    return BACKLOG_ITEMS.filter((item) => item.track === track);
  }, [track]);

  const counts = useMemo(
    () => ({
      total: BACKLOG_ITEMS.length,
      shipped: BACKLOG_ITEMS.filter((i) => i.status === "SHIPPED").length,
      active: BACKLOG_ITEMS.filter((i) => i.status === "IN_PROGRESS").length,
      planned: BACKLOG_ITEMS.filter((i) => i.status === "PLANNED").length,
    }),
    []
  );

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <section className="rounded-3xl bg-[#193B33] p-6 text-white shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#AEEDCB] hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <span className="rounded-full bg-[#AEEDCB]/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#AEEDCB]">
            UTF-8 ASCII Safe
          </span>
        </div>

        <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
          EcoCycle Release and Pilot Backlog
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-sm">
          Track route reliability, two-stage weighbridge verification, sensor calibration, and compliance items in one place.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[11px] uppercase text-white/70">Total Items</div>
            <div className="mt-0.5 text-xl font-extrabold">{counts.total}</div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[11px] uppercase text-white/70">Shipped</div>
            <div className="mt-0.5 text-xl font-extrabold text-[#AEEDCB]">
              {counts.shipped}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[11px] uppercase text-white/70">In Progress</div>
            <div className="mt-0.5 text-xl font-extrabold text-amber-300">
              {counts.active}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <div className="text-[11px] uppercase text-white/70">Planned</div>
            <div className="mt-0.5 text-xl font-extrabold">{counts.planned}</div>
          </div>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {(
          [
            ["ALL", "All Tracks"],
            ["ROUTE_FIX", "Routes"],
            ["DATA_MRV", "Data and MRV"],
            ["HARDWARE", "Hardware"],
            ["COMPLIANCE", "Compliance"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTrack(key)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              track === key
                ? "bg-[#193B33] text-[#AEEDCB]"
                : "border border-[#D3DBD6] bg-white text-[#193B33] hover:bg-[#F4F7F5]"
            }`}
          >
            {label}
          </button>
        ))}
      </section>

      <section className="space-y-3">
        {filtered.map((item) => (
          <article
            key={item.id}
            className="rounded-2xl border border-[#D3DBD6] bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-xs font-bold text-[#306D52]">
                <Layers className="h-3.5 w-3.5" />
                <span>{item.id}</span>
                <span className="text-[#5C6B65]">/ {item.track}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusStyle(item.status)}`}
              >
                {item.status === "SHIPPED" ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : item.status === "IN_PROGRESS" ? (
                  <Clock className="h-3 w-3" />
                ) : (
                  <ShieldAlert className="h-3 w-3" />
                )}
                {item.status.replace("_", " ")}
              </span>
            </div>

            <h2 className="mt-2 text-base font-bold text-[#193B33]">
              {item.title}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[#5C6B65]">
              {item.summary}
            </p>
            <p className="mt-2 rounded-lg bg-[#F4F7F5] px-3 py-1.5 text-[11px] font-medium text-[#193B33]">
              Note: {item.ownerNote}
            </p>
          </article>
        ))}
      </section>

      <footer className="flex flex-wrap gap-3 pt-1 text-xs font-semibold text-[#306D52]">
        <Link href="/scan" className="underline hover:text-[#193B33]">
          Open /scan
        </Link>
        <Link href="/collector" className="underline hover:text-[#193B33]">
          Open /collector
        </Link>
        <Link href="/hub" className="underline hover:text-[#193B33]">
          Open /hub
        </Link>
        <Link href="/dashboard" className="underline hover:text-[#193B33]">
          Open /dashboard
        </Link>
      </footer>
    </div>
  );
}