-- ============================================================================
-- ECOCYCLE MIGRATION 004:
-- GRA Excise Tax Stamp QR Dedup, Campus Sanitation Clubs, Frugal Drop Bins
-- & Zero-PII Public Batch Verification Views
-- Safe & Idempotent (run in Supabase SQL Editor for ecocycle-prod)
-- ============================================================================

create extension if not exists pgcrypto;

create or replace function public.ecocycle_sha256_hex(input_text text)
returns text
language sql
immutable
set search_path = public, extensions
as $$
    select encode(digest(convert_to(coalesce(input_text, ''), 'UTF8'), 'sha256'), 'hex');
$$;

-- 1. Campus & School Sanitation Clubs (Zero Student PII â€” Pseudonymous Club IDs)
create table if not exists public.sanitation_clubs (
    club_code    text primary key,
    club_name    text not null,
    institution  text not null,
    zone_code    text not null default 'UG_LEGON',
    website_url  text,
    active       boolean not null default true,
    created_at   timestamptz not null default now()
);

insert into public.sanitation_clubs (club_code, club_name, institution, zone_code, website_url)
values
    ('CLB-UGL-GAYO',    'GAYO Eco Club (UG Legon)',     'University of Ghana, Legon', 'UG_LEGON', 'https://greenafricayouth.com/gayo-eco-club/'),
    ('CLB-GH-ZOOMKIDS', 'Zoomkids Environmental Club',  'Zoomlion Foundation Ghana',  'ACCRA',    'https://www.zoomlionfoundation.org/zoomkids-club/'),
    ('CLB-ACC-FAFALI',  'Fafali Environmental Club',    'Fafali Organization Accra',  'ACCRA',    'https://fafaliorganization.org/'),
    ('CLB-UGL-WALKBY',  'UG Legon Open Walk-By Drop',   'University of Ghana, Legon', 'UG_LEGON', null)
on conflict (club_code) do nothing;

-- 2. Frugal Digital Drop Bins (QR Walk-By + Optional ESP32 Ultrasonic Fill Sensor)
-- Strictly Track 1 (DOMESTIC_PLASTIC_PACKAGING) â€” isolated from EU/UK CBAM metals
create table if not exists public.digital_drop_bins (
    bin_code        text primary key,
    zone_code       text not null default 'UG_LEGON',
    location_label  text not null,
    club_code       text references public.sanitation_clubs(club_code) on delete set null,
    material_stream text not null default 'DOMESTIC_PLASTIC_PACKAGING'
                    check (material_stream = 'DOMESTIC_PLASTIC_PACKAGING'),
    fill_pct        numeric(5, 2) default 0.00 check (fill_pct >= 0 and fill_pct <= 100),
    device_id       text,
    last_ping_at    timestamptz,
    created_at      timestamptz not null default now()
);

insert into public.digital_drop_bins (bin_code, zone_code, location_label, club_code)
values
    ('BIN-UGL-NIGHTMKT-01', 'UG_LEGON', 'UG Night Market Walkway',      'CLB-UGL-GAYO'),
    ('BIN-UGL-BUSH-01',     'UG_LEGON', 'Bush Canteen Recycling Point', 'CLB-UGL-GAYO'),
    ('BIN-UGL-PENT-01',     'UG_LEGON', 'Pentagon Hostel Entrance',     'CLB-UGL-WALKBY')
on conflict (bin_code) do nothing;

-- 3. GRA Excise Tax Stamp Local-Hash Deduplication Registry
-- Stores ONLY domain-separated SHA-256 hashes (never raw stamps, never queries GRA)
create table if not exists public.gra_stamp_claims (
    stamp_hash     text primary key check (stamp_hash ~ '^[0-9a-f]{64}$'),
    club_code      text not null default 'CLB-UGL-WALKBY'
                   references public.sanitation_clubs(club_code),
    bin_code       text references public.digital_drop_bins(bin_code) on delete set null,
    zone_code      text not null default 'UG_LEGON',
    material_code  text not null default 'PET 01',
    est_weight_kg  numeric(6, 3) not null default 0.025 check (est_weight_kg > 0 and est_weight_kg <= 2.0),
    claimed_at     timestamptz not null default now()
);

create index if not exists idx_gra_claims_club_time on public.gra_stamp_claims (club_code, claimed_at desc);

-- 4. Additive Columns on Existing waste_events Table
alter table public.waste_events add column if not exists gra_excise_stamp_hash text;
alter table public.waste_events add column if not exists club_code text;
alter table public.waste_events add column if not exists bin_code text;
alter table public.waste_events add column if not exists rpet_trace_track text default 'DOMESTIC_VOLUNTARY';

create unique index if not exists idx_waste_events_gra_hash_unique
    on public.waste_events (gra_excise_stamp_hash)
    where gra_excise_stamp_hash is not null;

-- 5. Atomic Anti-Duplicate Walk-By PET Claim RPC (Non-Custodial under Act 987)
create or replace function public.claim_gra_pet_stamp(
    p_stamp_hash     text,
    p_club_code      text default 'CLB-UGL-WALKBY',
    p_bin_code       text default null,
    p_zone_code      text default 'UG_LEGON',
    p_est_weight_kg  numeric default 0.025
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
    v_clean_hash  text := lower(trim(coalesce(p_stamp_hash, '')));
    v_club        text := coalesce(nullif(trim(p_club_code), ''), 'CLB-UGL-WALKBY');
    v_bin         text := nullif(trim(coalesce(p_bin_code, '')), '');
    v_inserted    text;
begin
    if v_clean_hash !~ '^[0-9a-f]{64}$' then
        return jsonb_build_object(
            'status', 'invalid',
            'message', 'Expected a 64-character local SHA-256 hash of the stamp payload.'
        );
    end if;

    if not exists (select 1 from public.sanitation_clubs where club_code = v_club and active = true) then
        v_club := 'CLB-UGL-WALKBY';
    end if;

    if v_bin is not null and not exists (select 1 from public.digital_drop_bins where bin_code = v_bin) then
        v_bin := null;
    end if;

    insert into public.gra_stamp_claims (stamp_hash, club_code, bin_code, zone_code, est_weight_kg)
    values (
        v_clean_hash,
        v_club,
        v_bin,
        coalesce(nullif(trim(p_zone_code), ''), 'UG_LEGON'),
        least(greatest(coalesce(p_est_weight_kg, 0.025), 0.010), 2.000)
    )
    on conflict (stamp_hash) do nothing
    returning stamp_hash into v_inserted;

    if v_inserted is null then
        return jsonb_build_object(
            'status', 'duplicate',
            'material_code', 'PET 01',
            'message', 'Duplicate bottle blocked: this GRA Excise Tax Stamp hash was already logged.'
        );
    end if;

    return jsonb_build_object(
        'status', 'accepted',
        'material_code', 'PET 01',
        'club_code', v_club,
        'bin_code', v_bin,
        'est_weight_kg', p_est_weight_kg,
        'message', 'Unique PET bottle verified via offline SHA-256 stamp hash (zero Vision API cost).'
    );
end;
$$;

-- 6. Zero-PII Public Aggregated Views (Club Impact + Permanent /verify/[batchUuid] Ledger)
create or replace view public.v_public_club_pet_impact as
select
    c.club_code,
    c.club_name,
    c.institution,
    c.zone_code,
    c.website_url,
    count(g.stamp_hash)::integer                        as verified_bottle_count,
    round(coalesce(sum(g.est_weight_kg), 0), 3)         as est_pet_kg,
    max(g.claimed_at)                                   as last_drop_at
from public.sanitation_clubs c
left join public.gra_stamp_claims g on g.club_code = c.club_code
where c.active = true
group by c.club_code, c.club_name, c.institution, c.zone_code, c.website_url;

create or replace view public.v_public_batch_verify as
select
    b.batch_uuid,
    b.material_stream::text                             as material_stream,
    case
        when b.material_stream::text = 'CBAM_SCRAP_METAL'
            then 'TRACK_2_CBAM_PRE_AUDIT_METAL'
        else 'TRACK_1_DOMESTIC_CIRCULAR_NON_CBAM'
    end                                                 as regulatory_track,
    b.zone_code,
    b.status::text                                      as status,
    b.est_total_weight_kg,
    b.verified_batch_kg,
    b.discrepancy_pct,
    b.hub_verified_at,
    b.created_at,
    public.ecocycle_sha256_hex(
        b.batch_uuid::text || '|' ||
        b.material_stream::text || '|' ||
        b.zone_code || '|' ||
        coalesce(b.verified_batch_kg::text, '0') || '|' ||
        coalesce(to_char(b.hub_verified_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'), '')
    )                                                   as batch_digest_sha256
from public.collector_batches b
where b.status = 'VERIFIED';

-- 7. Row-Level Security & Least-Privilege Grants
alter table public.sanitation_clubs enable row level security;
alter table public.digital_drop_bins enable row level security;
alter table public.gra_stamp_claims enable row level security;

drop policy if exists "Public read active sanitation clubs" on public.sanitation_clubs;
create policy "Public read active sanitation clubs"
    on public.sanitation_clubs for select using (active = true);

drop policy if exists "Public read digital drop bins" on public.digital_drop_bins;
create policy "Public read digital drop bins"
    on public.digital_drop_bins for select using (true);

grant select on public.sanitation_clubs, public.digital_drop_bins, public.v_public_club_pet_impact, public.v_public_batch_verify to anon, authenticated;
grant execute on function public.claim_gra_pet_stamp(text, text, text, text, numeric) to anon, authenticated;