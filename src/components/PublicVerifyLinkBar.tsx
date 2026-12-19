'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ShieldCheck, Copy, Check, ExternalLink } from 'lucide-react';

interface PublicVerifyLinkBarProps {
  batchUuid: string;
  materialStream: string;
}

export default function PublicVerifyLinkBar({
  batchUuid,
  materialStream,
}: PublicVerifyLinkBarProps) {
  const [copied, setCopied] = useState(false);
  const path = `/verify/${batchUuid}`;

  async function handleCopy() {
    try {
      const fullUrl =
        typeof window !== 'undefined' ? `${window.location.origin}${path}` : path;
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  const isCbam = materialStream === 'CBAM_SCRAP_METAL';

  return (
    <div className="rounded-2xl border border-[#306D52]/30 bg-[#F2F9F5] p-3.5 text-[#193B33] shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#306D52]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>Public Zero-PII Verification Link Ready</span>
        </div>
        <span className="rounded-full bg-[#193B33] px-2 py-0.5 text-[10px] font-semibold text-white">
          {isCbam ? 'Track 2 Â· CBAM' : 'Track 1 Â· Domestic'}
        </span>
      </div>

      <p className="mt-1 truncate font-mono text-[11px] text-[#193B33]/75">{path}</p>

      <div className="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#193B33] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#306D52] transition"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#AEEDCB]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Link Copied' : 'Copy Verify Link'}
        </button>

        <Link
          href={path}
          target="_blank"
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#193B33]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#193B33] hover:bg-[#E8F3EC] transition"
        >
          Open Public Proof <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}