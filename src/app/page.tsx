import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-md p-6 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">EcoCycle Field OS</h1>
          <p className="text-sm text-gray-600">
            Offline-first scanner, roaming manifests, weighbridge lock, and EPA/Physics view.
          </p>
        </div>
        <Link href="/login" className="rounded border px-3 py-1.5 text-xs font-semibold">
          Sign In
        </Link>
      </div>

      <div className="space-y-3">
        <Link href="/scan" className="block rounded-lg border p-4 hover:bg-gray-50">
          <p className="font-semibold">1. Household / Auditor Scanner</p>
          <p className="text-xs text-gray-600">
            Real Gemini Vision 11-class capture, melamine disambiguation, and surcharge/leak tags.
          </p>
        </Link>

        <Link href="/collector" className="block rounded-lg border p-4 hover:bg-gray-50">
          <p className="font-semibold">2. Roaming Collector Manifest</p>
          <p className="text-xs text-gray-600">
            Group gate-confirmed pickups by stream (Plastics vs. CBAM Scrap Metals).
          </p>
        </Link>

        <Link href="/hub" className="block rounded-lg border p-4 hover:bg-gray-50">
          <p className="font-semibold">3. Hub Weighbridge Lock (Stage 2)</p>
          <p className="text-xs text-gray-600">
            Single bulk scale verification with ±15% mass-balance enforcement.
          </p>
        </Link>

        <Link href="/dashboard" className="block rounded-lg border border-emerald-300 bg-emerald-50/50 p-4 hover:bg-emerald-50">
          <p className="font-semibold text-emerald-900">4. EPA &amp; Physics Dashboard (Zero PII)</p>
          <p className="text-xs text-emerald-800">
            Zone packaging mix, CBAM verified scrap tonnage, calibrated PM2.5, and CSV export.
          </p>
        </Link>
      </div>
    </main>
  );
}
