-- ============================================================
-- PHASE 4: GHANA GF-GAM CLEAN-GOLD PROVENANCE (ISOLATED LEDGER)
-- Idempotent: safe to re-run on ecocycle-prod (main PRODUCTION)
-- Strictly isolated from waste_events & EU CBAM scrap metals
-- ============================================================

create table if not exists public.gold_clean_lots (
  lot_id                   text primary key,
  goldbod_assay_ref        text not null,
  minerals_comm_license    text not null,
  district                 text not null,
  lane                     text not null check (lane in ('GHANA_CLEAN_PRIMARY', 'RECYCLED_HEIRLOOM_GOLD')),
  input_pure_gold_g        numeric(10, 3) not null check (input_pure_gold_g > 0),
  fineness_assay           numeric(6, 2) not null default 999.00,
  extraction_method        text not null check (extraction_method in ('GRAVITY_BORAX_HG_FREE', 'CLOSED_RETORT_TRANSITION', 'UNVERIFIED_AMALGAM')),
  trace_hg_ppm             numeric(6, 2) not null default 0.00,
  forest_reserve_overlap   boolean not null default false,
  river_buffer_clear       boolean not null default true,
  sentinel_turbidity_clear boolean not null default true,
  independent_auditor_id   text not null,
  independent_audit_signed boolean not null default false,
  heirloom_kyc_hash        text,
  created_at               timestamptz not null default now()
);

create table if not exists public.gold_bench_hallmarks (
  passport_id              text primary key,
  lot_id                   text not null references public.gold_clean_lots(lot_id),
  workshop_name            text not null,
  workshop_category        text not null check (workshop_category in ('CATEGORY_A_ARTISAN', 'CATEGORY_B_MEDIUM', 'CATEGORY_C_LARGE')),
  item_name                text not null,
  gross_weight_g           numeric(10, 3) not null check (gross_weight_g > 0),
  fineness                 numeric(6, 2) not null check (fineness > 0 and fineness <= 1000),
  pure_gold_consumed_g     numeric(10, 3) not null check (pure_gold_consumed_g > 0),
  bench_filings_g          numeric(10, 3) not null default 0.000 check (bench_filings_g >= 0),
  sha256_seal              text not null,
  minted_at                timestamptz not null default now()
);

create index if not exists idx_gold_hallmarks_lot
  on public.gold_bench_hallmarks (lot_id, minted_at desc);

-- Hard 4-Gate Anti-Laundering Trigger (Server-Authoritative DB Lock)
create or replace function public.enforce_gold_bench_mass_balance()
returns trigger language plpgsql as $$
declare
  v_lot        public.gold_clean_lots%rowtype;
  v_used_pure  numeric(10, 3);
begin
  select * into v_lot from public.gold_clean_lots where lot_id = new.lot_id;

  if not found then
    raise exception 'Unknown GoldBod lot_id: %', new.lot_id;
  end if;

  if v_lot.lane = 'GHANA_CLEAN_PRIMARY' then
    if v_lot.forest_reserve_overlap or not v_lot.river_buffer_clear or not v_lot.sentinel_turbidity_clear then
      raise exception 'Gate 1 FAIL: Lot % failed geofence / river-buffer / satellite check', new.lot_id;
    end if;
    if v_lot.extraction_method = 'UNVERIFIED_AMALGAM' or v_lot.trace_hg_ppm > 1.0 then
      raise exception 'Gate 2 FAIL: Lot % failed mercury-free assay check', new.lot_id;
    end if;
  elsif coalesce(trim(v_lot.heirloom_kyc_hash), '') = '' then
    raise exception 'Heirloom KYC FAIL: Lot % missing customer ownership hash', new.lot_id;
  end if;

  if not v_lot.independent_audit_signed then
    raise exception 'Gate 4 FAIL: Lot % missing independent auditor signature', new.lot_id;
  end if;

  select coalesce(sum(pure_gold_consumed_g + bench_filings_g), 0)
    into v_used_pure
    from public.gold_bench_hallmarks
   where lot_id = new.lot_id
     and passport_id <> new.passport_id;

  if (v_used_pure + new.pure_gold_consumed_g + new.bench_filings_g) > (v_lot.input_pure_gold_g + 0.001) then
    raise exception 'Gate 3 MASS-BALANCE BLOCK: Exceeds verified clean gold input (% g) for lot %',
      v_lot.input_pure_gold_g, new.lot_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_gold_bench_mass_balance on public.gold_bench_hallmarks;
create trigger trg_enforce_gold_bench_mass_balance
before insert or update on public.gold_bench_hallmarks
for each row execute function public.enforce_gold_bench_mass_balance();

-- PII-Free Public Buyer Verification View
create or replace view public.v_public_gold_passport as
select
  h.passport_id,
  h.lot_id,
  l.lane,
  l.district,
  l.extraction_method,
  l.independent_auditor_id,
  h.workshop_name,
  h.workshop_category,
  h.item_name,
  h.gross_weight_g,
  h.fineness,
  h.pure_gold_consumed_g,
  h.bench_filings_g,
  h.sha256_seal,
  h.minted_at
from public.gold_bench_hallmarks h
join public.gold_clean_lots l on l.lot_id = h.lot_id;

-- RLS Policies (Prototype open-demo; lock write policies to GOLDBOD_ASSAYER / WORKSHOP JWT in prod)
alter table public.gold_clean_lots enable row level security;
alter table public.gold_bench_hallmarks enable row level security;

drop policy if exists "Public read gold_clean_lots" on public.gold_clean_lots;
create policy "Public read gold_clean_lots"
  on public.gold_clean_lots for select using (true);

drop policy if exists "Demo update gold_clean_lots flags" on public.gold_clean_lots;
create policy "Demo update gold_clean_lots flags"
  on public.gold_clean_lots for update using (true) with check (true);

drop policy if exists "Public read gold_bench_hallmarks" on public.gold_bench_hallmarks;
create policy "Public read gold_bench_hallmarks"
  on public.gold_bench_hallmarks for select using (true);

drop policy if exists "Insert hallmarked pieces through 4-gate trigger" on public.gold_bench_hallmarks;
create policy "Insert hallmarked pieces through 4-gate trigger"
  on public.gold_bench_hallmarks for insert with check (true);

grant select on public.v_public_gold_passport to anon, authenticated;

-- Seed 3 Reference Pilot Lots (Clean Primary, Galamsey Risk Hold, Family Heirloom)
insert into public.gold_clean_lots (
  lot_id, goldbod_assay_ref, minerals_comm_license, district, lane,
  input_pure_gold_g, fineness_assay, extraction_method, trace_hg_ppm,
  forest_reserve_overlap, river_buffer_clear, sentinel_turbidity_clear,
  independent_auditor_id, independent_audit_signed, heirloom_kyc_hash
) values
(
  'GB-2026-TKW-0418', 'ASSAY-ACC-99421', 'MC-SSML-WR-0814',
  'Tarkwa-Nsuaem (Western)', 'GHANA_CLEAN_PRIMARY',
  50.000, 999.20, 'GRAVITY_BORAX_HG_FREE', 0.12,
  false, true, true, 'IND-AUD-GH-07 (OECD Accredited)', true, null
),
(
  'GB-2026-OBU-0192', 'ASSAY-KUM-33108', 'MC-SSML-AS-1120',
  'Obuasi East (Ashanti)', 'GHANA_CLEAN_PRIMARY',
  25.000, 998.50, 'UNVERIFIED_AMALGAM', 14.80,
  false, false, false, 'PENDING_REVIEW', false, null
),
(
  'HRLM-2026-OSU-0049', 'BENCH-INTAKE-OSU-49', 'CUSTOMER_HEIRLOOM_KYC',
  'Osu / Accra (Family Heirloom Intake)', 'RECYCLED_HEIRLOOM_GOLD',
  18.330, 916.70, 'GRAVITY_BORAX_HG_FREE', 0.00,
  false, true, true, 'KYC-WITNESS-OSU-12', true, 'GHA-KYC-HASH-8841F'
)
on conflict (lot_id) do nothing;