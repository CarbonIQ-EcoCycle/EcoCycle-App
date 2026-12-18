'use client';

import React, { useState } from 'react';
import GraStampQrGate from '@/components/GraStampQrGate';
import SanitationClubsPanel from '@/components/SanitationClubsPanel';

export default function WalkByPickupPage() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#306D52]">
          Track 1 Â· Campus Circularity &amp; Walk-By PET Pickup
        </p>
        <h1 className="mt-1 text-2xl font-extrabold text-[#193B33]">
          Digital Drop Bins &amp; Sanitation Clubs
        </h1>
        <p className="mt-1 text-sm text-[#193B33]/75">
          Scan any PET drink bottle&apos;s GRA Excise Tax Stamp while walking to log a verified,
          anti-duplicate drop for your UG Legon or Accra sanitation club.
        </p>
      </div>

      <GraStampQrGate onBottleVerified={() => setRefreshKey((k) => k + 1)} />
      <SanitationClubsPanel refreshKey={refreshKey} />
    </main>
  );
}