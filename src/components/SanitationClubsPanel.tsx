'use client';

import React, { useEffect, useState } from 'react';
import { Users, ExternalLink, Trash2, Waves } from 'lucide-react';
import { getEcoCyclePublicSupabase } from '@/lib/graStampHash';

interface ClubImpactRow {
  club_code: string;
  club_name: string;
  institution: string;
  zone_code: string;
  website_url: string | null;
  verified_bottle_count: number;
  est_pet_kg: number;
}

interface DropBinRow {
  bin_code: string;
  location_label: string;
  zone_code: string;
  club_code: string | null;
  fill_pct: number;
}

const FALLBACK_CLUBS: ClubImpactRow[] = [
  {
    club_code: 'CLB-UGL-GAYO',
    club_name: 'GAYO Eco Club (UG Legon)',
    institution: 'University of Ghana, Legon',
    zone_code: 'UG_LEGON',
    website_url: 'https://greenafricayouth.com/gayo-eco-club/',
    verified_bottle_count: 0,
    est_pet_kg: 0,
  },
  {
    club_code: 'CLB-GH-ZOOMKIDS',
    club_name: 'Zoomkids Environmental Club',
    institution: 'Zoomlion Foundation Ghana',
    zone_code: 'ACCRA',
    website_url: 'https://www.zoomlionfoundation.org/zoomkids-club/',
    verified_bottle_count: 0,
    est_pet_kg: 0,
  },
  {
    club_code: 'CLB-ACC-FAFALI',
    club_name: 'Fafali Environmental Club',
    institution: 'Fafali Organization Accra',
    zone_code: 'ACCRA',
    website_url: 'https://fafaliorganization.org/',
    verified_bottle_count: 0,
    est_pet_kg: 0,
  },
];

const FALLBACK_BINS: DropBinRow[] = [
  { bin_code: 'BIN-UGL-NIGHTMKT-01', location_label: 'UG Night Market Walkway', zone_code: 'UG_LEGON', club_code: 'CLB-UGL-GAYO', fill_pct: 0 },
  { bin_code: 'BIN-UGL-BUSH-01', location_label: 'Bush Canteen Recycling Point', zone_code: 'UG_LEGON', club_code: 'CLB-UGL-GAYO', fill_pct: 0 },
  { bin_code: 'BIN-UGL-PENT-01', location_label: 'Pentagon Hostel Entrance', zone_code: 'UG_LEGON', club_code: 'CLB-UGL-WALKBY', fill_pct: 0 },
];

export default function SanitationClubsPanel({ refreshKey = 0 }: { refreshKey?: number }) {
  const [clubs, setClubs] = useState<ClubImpactRow[]>(FALLBACK_CLUBS);
  const [bins, setBins] = useState<DropBinRow[]>(FALLBACK_BINS);

  useEffect(() => {
    async function load() {
      const supabase = getEcoCyclePublicSupabase();
      if (!supabase) return;

      const [clubRes, binRes] = await Promise.all([
        supabase
          .from('v_public_club_pet_impact')
          .select('*')
          .order('verified_bottle_count', { ascending: false }),
        supabase.from('digital_drop_bins').select('bin_code, location_label, zone_code, club_code, fill_pct'),
      ]);

      if (!clubRes.error && clubRes.data && clubRes.data.length > 0) {
        setClubs(clubRes.data as ClubImpactRow[]);
      }
      if (!binRes.error && binRes.data && binRes.data.length > 0) {
        setBins(binRes.data as DropBinRow[]);
      }
    }
    load();
  }, [refreshKey]);

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-[#306D52]/20 bg-white p-5 text-[#193B33] shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[#306D52]" />
            <h2 className="text-base font-bold">Campus &amp; School Sanitation Clubs (Zero PII)</h2>
          </div>
          <span className="rounded-full bg-[#AEEDCB]/45 px-2.5 py-0.5 text-[11px] font-semibold text-[#193B33]">
            Track 1 Â· Voluntary rPET
          </span>
        </div>

        <div className="mt-3 divide-y divide-[#193B33]/10">
          {clubs.map((club) => (
            <div key={club.club_code} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <div className="flex items-center gap-2 font-bold">
                  <span>{club.club_name}</span>
                  {club.website_url && (
                    <a
                      href={club.website_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 text-[11px] font-medium text-[#306D52] hover:underline"
                    >
                      Site <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <p className="text-[11px] text-[#193B33]/65">
                  {club.institution} &middot; ID: <span className="font-mono">{club.club_code}</span>
                </p>
              </div>
              <div className="text-right">
                <div className="text-sm font-extrabold text-[#306D52]">
                  {club.verified_bottle_count} PET
                </div>
                <div className="text-[11px] text-[#193B33]/65">{club.est_pet_kg} kg est.</div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#F2F9F5] p-3 text-[11px] text-[#193B33]/80">
          <Waves className="mt-0.5 h-4 w-4 shrink-0 text-[#306D52]" />
          <p>
            Track 1 PET batches align with coastal ocean-bound rPET traceability standards (modeled
            on{' '}
            <a
              href="https://www.preventedoceanplastic.com/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline"
            >
              Prevented Ocean Plastic
            </a>
            ) and stay strictly isolated from EU/UK CBAM secondary scrap metal manifests.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#306D52]/20 bg-white p-5 text-[#193B33] shadow-sm">
        <div className="flex items-center gap-2">
          <Trash2 className="h-5 w-5 text-[#306D52]" />
          <h2 className="text-base font-bold">UG Makerspace Frugal Digital Drop Bins</h2>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {bins.map((bin) => (
            <div key={bin.bin_code} className="rounded-xl border border-[#193B33]/10 bg-[#F7FAF8] p-3 text-xs">
              <div className="font-bold">{bin.location_label}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#193B33]/65">{bin.bin_code}</div>
              <div className="mt-2 flex items-center justify-between text-[11px]">
                <span>Ultrasonic Fill</span>
                <span className="font-bold text-[#306D52]">{bin.fill_pct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#193B33]/10">
                <div
                  className="h-full rounded-full bg-[#306D52]"
                  style={{ width: `${Math.min(100, Math.max(0, Number(bin.fill_pct) || 0))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}