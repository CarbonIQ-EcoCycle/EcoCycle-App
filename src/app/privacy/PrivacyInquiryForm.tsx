"use client";

import { useState } from "react";

export default function PrivacyInquiryForm() {
  const [topic, setTopic] = useState("Data Access or Export");
  const [details, setDetails] = useState("");
  const [refId, setRefId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!details.trim()) return;
    setRefId("PRV-" + Date.now().toString(36).toUpperCase());
    setCopied(false);
  };

  const summaryText = refId
    ? `Reference: ${refId}\nApp: EcoCycle Field OS (com.ecocycle.app)\nTopic: ${topic}\nDetails: ${details.trim()}`
    : "";

  const portalUrl = refId
    ? "https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues/new?title=" +
      encodeURIComponent(`[Privacy ${refId}] ${topic}`) +
      "&body=" +
      encodeURIComponent(
        `Reference ID: ${refId}\nApp: EcoCycle Field OS (com.ecocycle.app)\nRequest Type: ${topic}\n\nNote: Do not include passwords or sensitive financial credentials in public tickets. Summarize your request below:\n${details.trim()}`
      )
    : "https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues";

  const handleCopy = async () => {
    if (!summaryText) return;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-neutral-200 bg-white p-5">
      <h2 className="text-lg font-semibold text-neutral-900">
        Submit a Privacy or Data Inquiry (Web Form)
      </h2>
      <p className="text-sm text-neutral-700">
        Generate a tracked privacy reference below and submit it through our public web support portal. Inquiries are reviewed within 7 business days.
      </p>
      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label htmlFor="eco-privacyinquiryform-select" className="mb-1 block text-xs font-semibold uppercase text-neutral-600">
            Inquiry Type
          </label>
          <select id="eco-privacyinquiryform-select" name="eco-privacyinquiryform-select"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          >
            <option>Data Access or Export</option>
            <option>Data Correction or Deletion</option>
            <option>Permissions &amp; Security Question</option>
            <option>Ghana Data Protection Act (Act 843) Inquiry</option>
          </select>
        </div>
        <div>
          <label htmlFor="eco-privacyinquiryform-describe-your-privacy-or-dat" className="mb-1 block text-xs font-semibold uppercase text-neutral-600">
            Request Summary (avoid passwords or sensitive numbers)
          </label>
          <textarea id="eco-privacyinquiryform-describe-your-privacy-or-dat" name="eco-privacyinquiryform-describe-your-privacy-or-dat"
            required
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Describe your privacy or data request..."
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm focus:border-neutral-900 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          Generate Inquiry Reference
        </button>
      </form>

      {refId && (
        <div className="space-y-3 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950">
          <p className="font-semibold">Inquiry Reference Ready: {refId}</p>
          <div className="flex flex-wrap gap-2">
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block rounded-lg bg-neutral-900 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800"
            >
              Submit via Web Support Portal &rarr;
            </a>
            <button
              type="button"
              onClick={handleCopy}
              className="rounded-lg border border-neutral-900 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 hover:bg-neutral-100"
            >
              {copied ? "Reference Copied" : "Copy Reference"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}