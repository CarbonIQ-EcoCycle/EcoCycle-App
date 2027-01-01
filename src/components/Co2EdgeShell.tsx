"use client";

import React from "react";
import Link from "next/link";
import "../styles/co2-edge-fluent.css";

interface Co2EdgeShellProps {
  moduleTitle: string;
  moduleSubtitle: string;
  children: React.ReactNode;
}

export default function Co2EdgeShell(props: Co2EdgeShellProps) {
  const rec = props as unknown as Record<string, unknown>;
  const moduleTitle = String(rec.moduleTitle ?? rec.title ?? "Module");
  const moduleSubtitle = String(rec.moduleSubtitle ?? rec.subtitle ?? "");
  const children = rec.children as React.ReactNode;

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-slate-900">
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs sm:px-6">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-slate-600">
            <Link
              href="/"
              className="font-semibold text-[#003654] hover:underline"
            >
              Home
            </Link>
            <span className="text-slate-400" aria-hidden="true">/</span>
            <span className="font-semibold text-slate-900">{moduleTitle}</span>
            {moduleSubtitle ? (
              <>
                <span className="hidden text-slate-400 sm:inline" aria-hidden="true">&middot;</span>
                <span className="hidden text-slate-600 sm:inline">{moduleSubtitle}</span>
              </>
            ) : null}
          </nav>

          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            Act 987 Non-Custodial &middot; Act 843 Zero-PII
          </span>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {children}
      </div>
    </div>
  );
}
