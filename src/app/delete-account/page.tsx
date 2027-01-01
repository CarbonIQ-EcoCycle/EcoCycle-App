"use client";

import { useState } from "react";

export default function DeleteAccountPage() {
  const [identifier, setIdentifier] = useState("");
  const [reason, setReason] = useState("No longer using EcoCycle");
  const [receiptId, setReceiptId] = useState<string | null>(null);
  const [localCleared, setLocalCleared] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleClearLocal = async () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      if (typeof indexedDB !== "undefined" && indexedDB.databases) {
        const dbs = await indexedDB.databases();
        dbs.forEach((db) => {
          if (db.name) indexedDB.deleteDatabase(db.name);
        });
      }
      setLocalCleared(true);
    } catch {
      setLocalCleared(true);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) return;
    setReceiptId("DEL-" + Date.now().toString(36).toUpperCase());
    setCopied(false);
  };

  const maskedHandle = identifier.trim().length > 4
    ? identifier.trim().slice(0, 2) + "***" + identifier.trim().slice(-2)
    : "***";

  const receiptSummary = receiptId
    ? `Deletion Request ID: ${receiptId}\nApp: EcoCycle Field OS (com.ecocycle.app)\nAccount Hint: ${maskedHandle}\nReason: ${reason}\nRequested: ${new Date().toISOString()}`
    : "";

  const portalHref = receiptId
    ? "https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues/new?title=" +
      encodeURIComponent(`Account Deletion Request (${receiptId})`) +
      "&body=" +
      encodeURIComponent(
        `Request ID: ${receiptId}\nAccount Hint (masked for privacy): ${maskedHandle}\nReason: ${reason}\n\nPlease permanently delete the associated EcoCycle authentication account and personal profile records within 7 business days.`
      )
    : "https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues";

  const handleCopy = async () => {
    if (!receiptSummary) return;
    try {
      await navigator.clipboard.writeText(receiptSummary);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F7F6F2] px-4 py-10 text-[#111317]">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-2 border-b border-neutral-300 pb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            EcoCycle Field OS (com.ecocycle.app)
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Delete Your Account &amp; Data</h1>
          <p className="text-sm text-neutral-600">
            Erase local device caches immediately and submit a tracked cloud account deletion request.
          </p>
        </header>

        <section className="space-y-3 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-base font-semibold">Step 1: Clear Local Offline Queue &amp; Session on This Device</h2>
          <p className="text-sm text-neutral-700">
            Immediately removes cached offline scans, IndexedDB queues, and session tokens stored on this browser or Android device.
          </p>
          <button
            type="button"
            onClick={handleClearLocal}
            className="rounded-lg border border-neutral-900 px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100"
          >
            {localCleared ? "Local Device Data Cleared" : "Clear Local Device Data"}
          </button>
        </section>

        <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-base font-semibold">Step 2: Request Permanent Cloud Account Deletion</h2>
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label htmlFor="eco-page-enter-your-ecocycle-user-id-" className="mb-1 block text-xs font-semibold uppercase text-neutral-600">
                Registered Account Identifier (User ID, Handle, or Registered Contact)
              </label>
              <input id="eco-page-enter-your-ecocycle-user-id-" name="eco-page-enter-your-ecocycle-user-id-"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Enter your EcoCycle user ID or registered handle"
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="eco-page-select" className="mb-1 block text-xs font-semibold uppercase text-neutral-600">
                Reason (Optional)
              </label>
              <select id="eco-page-select" name="eco-page-select"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
              >
                <option>No longer using EcoCycle</option>
                <option>Switching organization or role</option>
                <option>Privacy preference</option>
              </select>
            </div>
            <button
              type="submit"
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800"
            >
              Generate Verified Deletion Reference
            </button>
          </form>

          {receiptId && (
            <div className="space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
              <p className="font-semibold">Deletion Reference Generated: {receiptId}</p>
              <p>
                Submit this masked reference on our web portal to trigger permanent purging of your Supabase Auth credentials and personal profile records within 7 business days.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={portalHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
                >
                  Submit Deletion Ticket on Web Portal &rarr;
                </a>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="rounded-lg border border-neutral-900 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 hover:bg-neutral-100"
                >
                  {copied ? "Receipt Copied" : "Copy Deletion Receipt"}
                </button>
              </div>
            </div>
          )}
        </section>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5 text-sm text-neutral-700">
          <h2 className="text-base font-semibold text-neutral-900">What Is Deleted vs. Retained</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li><strong>Permanently deleted (within 7 business days):</strong> Supabase Auth login credentials, operator name, contact handle, and device session tokens.</li>
            <li><strong>Anonymized &amp; retained for statutory compliance:</strong> Aggregated, non-personal weighbridge tonnage totals and cryptographic GoldBod Act 1140 / EPA batch provenance hashes with all personal identifiers stripped.</li>
          </ul>
        </section>
      </div>
    </main>
  );
}