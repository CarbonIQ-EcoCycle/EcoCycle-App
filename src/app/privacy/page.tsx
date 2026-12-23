import type { Metadata } from "next";
import PrivacyInquiryForm from "./PrivacyInquiryForm";

export const metadata: Metadata = {
  title: "Privacy Policy â€” EcoCycle Field OS",
  description: "Privacy Policy and Google Play Data Safety disclosures for EcoCycle Field OS (com.ecocycle.app).",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F7F6F2] px-4 py-10 text-[#111317]">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-2 border-b border-neutral-300 pb-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            Google Play Data Safety &amp; Ghana Data Protection Act (Act 843)
          </p>
          <h1 className="text-3xl font-bold tracking-tight">EcoCycle Field OS â€” Privacy Policy</h1>
          <p className="text-sm text-neutral-600">
            Package ID: <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs">com.ecocycle.app</code> &middot; Domain: <code className="rounded bg-neutral-200 px-1.5 py-0.5 text-xs">https://eco-cycle-app-iota.vercel.app</code> &middot; Effective: December 23, 2026
          </p>
        </header>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-neutral-900">1. Developer &amp; Scope</h2>
          <p className="text-sm text-neutral-700">
            EcoCycle Field OS is developed and maintained by the CarbonIQ / EcoCycle engineering team in Accra, Ghana. We enforce strict data minimization: only operational inputs needed for sustainability diagnostics, material sorting, supply sourcing, or hardware telemetry are processed. We do not sell personal data or run third-party ad trackers.
          </p>
        </section>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-neutral-900">2. Information Processed</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-neutral-700">
            <li><strong>Account Information:</strong> Sign-in credentials used to authenticate field auditors, collectors, hub operators, or GoldBod compliance verifiers via Supabase Auth.</li>
            <li><strong>Material Scans &amp; Batch Telemetry:</strong> Photos submitted to the 17-class waste scanner, material weights, and GoldBod GF-GAM / weighbridge compliance records synced to Supabase when online.</li>
            <li><strong>Offline Queue:</strong> Pending field batches cached in device IndexedDB so field operations continue offline.</li>
          </ul>
        </section>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-neutral-900">3. Device Permissions</h2>
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-neutral-700">
            <li><strong>INTERNET:</strong> Syncs field batches, 17-class AI classifications, and GoldBod verification passports over HTTPS.</li>
            <li><strong>CAMERA:</strong> Used only when scanning recyclables, glass cullet, timber packaging, or verification QR codes.</li>
          </ul>
        </section>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-neutral-900">4. Security &amp; Infrastructure Processors</h2>
          <p className="text-sm text-neutral-700">
            All network requests are encrypted in transit using HTTPS/TLS. When cloud synchronization or AI material classification is invoked, requests are processed solely by our configured infrastructure providers (Vercel, Supabase, and Google Gemini API) to deliver the requested output.
          </p>
        </section>

        <section className="space-y-2 rounded-xl border border-neutral-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-neutral-900">5. Account &amp; Data Deletion</h2>
          <p className="text-sm text-neutral-700">
            You can clear local device storage immediately and submit a permanent cloud account deletion request anytime using our dedicated web portal:
          </p>
          <a
            href="/delete-account"
            className="inline-block rounded-lg bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800"
          >
            Open Account Deletion Portal &rarr;
          </a>
        </section>

        <PrivacyInquiryForm />

        <footer className="border-t border-neutral-300 pt-4 text-xs text-neutral-600">
          Public developer support &amp; compliance portal:{" "}
          <a
            className="font-medium underline"
            href="https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues"
            target="_blank"
            rel="noopener noreferrer"
          >
            https://github.com/CarbonIQ-EcoCycle/EcoCycle-App/issues
          </a>
        </footer>
      </div>
    </main>
  );
}