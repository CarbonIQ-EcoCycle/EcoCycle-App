-- ============================================================
-- CARBONIQ / ECOCYCLE / EDGE — PHASE 3 UNIFIED MIGRATION
-- Idempotent: safe to run multiple times on ecocycle-prod
-- ============================================================

-- 1. Extend public.waste_events (GS1 603 EPR + MIL Accessory Leakage)
alter table public.waste_events
  add column if not exists ean13_barcode text,
  add column if not exists cap_separated boolean not null default false,
  add column if not exists accessory_contaminants text[] not null default '{}';

alter table public.waste_events
  drop constraint if exists chk_accessory_contaminants_valid;

alter table public.waste_events
  add constraint chk_accessory_contaminants_valid
  check (
    accessory_contaminants <@ array[
      'CUTLERY_PLASTIC',
      'CUTLERY_WRAPPER_FILM',
      'SAUCE_TUB_PP',
      'PET_BOTTLE'
    ]::text[]
  );

create index if not exists idx_waste_events_ean13
  on public.waste_events (ean13_barcode)
  where ean13_barcode is not null;

create index if not exists idx_waste_events_accessories_gin
  on public.waste_events using gin (accessory_contaminants);

-- 2. Domestic GS1 603 SKU Registry (Non-CBAM Plastic EPR)
create table if not exists public.product_sku_registry (
  ean13_barcode       text primary key,
  brand_name          text not null,
  product_name        text not null,
  producer_name       text not null,
  producer_location   text,
  fda_reg_no          text,
  primary_material    text not null,
  old_fadama_grade    text not null,
  cap_polymer         text not null,
  has_resin_code      boolean not null default false,
  est_dry_weight_g    numeric(6, 1) not null default 24.0,
  prep_instruction    text not null,
  verified_field_date date not null default current_date,
  created_at          timestamptz not null default now()
);

alter table public.product_sku_registry enable row level security;

drop policy if exists "Public read product_sku_registry" on public.product_sku_registry;
create policy "Public read product_sku_registry"
  on public.product_sku_registry for select using (true);

insert into public.product_sku_registry (
  ean13_barcode, brand_name, product_name, producer_name, producer_location,
  fda_reg_no, primary_material, old_fadama_grade, cap_polymer,
  has_resin_code, est_dry_weight_g, prep_instruction, verified_field_date
) values (
  '6034000165838',
  'Real Vine',
  'Real Fruit Juice - Pineapple, Ginger (500ml)',
  'RV Sale Direct',
  'GICEL Estates Block E 38/346, Accra-North',
  'FDA/DK 15-216',
  'RIGID_PP_PET',
  'PET_CLEAR',
  'HDPE_PP_WHITE',
  false,
  24.0,
  'Empty, rinse ginger pulp, unscrew white HDPE cap, and peel wrap label for top PET_CLEAR resale grade.',
  '2026-12-22'
) on conflict (ean13_barcode) do update set
  fda_reg_no = excluded.fda_reg_no,
  prep_instruction = excluded.prep_instruction;

-- 3. Edge CH-02 Commercial Grill Kiosk & Kitchen Thermal Telemetry
create table if not exists public.kitchen_kiosk_events (
  event_uuid            uuid primary key,
  device_id             text not null,
  zone_code             text not null,
  site_profile          text not null default 'COMMERCIAL_GRILL_KIOSK',
  cooking_fuel          text not null default 'COCONUT_BRIQUETTE',
  pm25_ug_m3            numeric(8, 2) not null,
  co_ppm                numeric(8, 2) not null,
  temp_c                numeric(5, 2),
  rh_pct                numeric(5, 2),
  alert_level           text not null default 'NOMINAL',
  buzzer_triggered      boolean not null default false,
  exhaust_fan_fault     boolean not null default false,
  relay1_cooling_on     boolean not null default false,
  relay2_chiller_vpp_on boolean not null default false,
  recorded_at           timestamptz not null default now()
);

create index if not exists idx_kiosk_events_zone_time
  on public.kitchen_kiosk_events (zone_code, recorded_at desc);

alter table public.kitchen_kiosk_events enable row level security;

drop policy if exists "Allow Edge kiosk telemetry insert" on public.kitchen_kiosk_events;
create policy "Allow Edge kiosk telemetry insert"
  on public.kitchen_kiosk_events for insert with check (true);

drop policy if exists "Allow read kiosk telemetry" on public.kitchen_kiosk_events;
create policy "Allow read kiosk telemetry"
  on public.kitchen_kiosk_events for select using (true);

-- 4. PII-Free Analytics Views (EPA MIL Leakage, Domestic EPR & Kiosk MRV)
create or replace view public.v_epa_accessory_leakage as
select
  zone_code,
  material_class,
  count(*)::int as total_audits,
  count(*) filter (where cardinality(accessory_contaminants) > 0)::int as audits_with_accessory_plastic,
  count(*) filter (
    where material_class in ('NATURAL_LEAF_LINER', 'UNLINED_AGRI_FIBER', 'COCONUT_HUSK_BRIQUETTE')
      and accessory_contaminants && array['CUTLERY_PLASTIC', 'CUTLERY_WRAPPER_FILM', 'SAUCE_TUB_PP']::text[]
  )::int as bsf_feedstock_contaminated_cnt,
  round(
    100.0 * count(*) filter (where cardinality(accessory_contaminants) > 0) / nullif(count(*), 0),
    1
  ) as accessory_leakage_pct
from public.waste_events
group by zone_code, material_class;

create or replace view public.v_epr_brand_recovery as
select
  e.ean13_barcode,
  coalesce(r.brand_name, 'UNREGISTERED_603_SKU') as brand_name,
  coalesce(r.product_name, 'Unknown GS1 SKU') as product_name,
  r.fda_reg_no,
  e.zone_code,
  count(*)::int as total_scanned_units,
  count(*) filter (where e.i_hub_verified = true)::int as hub_verified_units,
  count(*) filter (where e.cap_separated = true)::int as cap_separated_units,
  coalesce(sum(e.allocated_verified_kg), 0)::numeric(10, 2) as verified_mass_kg
from public.waste_events e
left join public.product_sku_registry r on r.ean13_barcode = e.ean13_barcode
where e.ean13_barcode is not null
  and e.material_stream = 'DOMESTIC_PLASTIC_PACKAGING'
group by e.ean13_barcode, r.brand_name, r.product_name, r.fda_reg_no, e.zone_code;

create or replace view public.v_kiosk_smoke_cooling_summary as
select
  zone_code,
  site_profile,
  cooking_fuel,
  count(*)::int as reading_count,
  round(avg(pm25_ug_m3), 1) as avg_pm25_ug_m3,
  round(avg(co_ppm), 1) as avg_co_ppm,
  count(*) filter (where exhaust_fan_fault = true)::int as fan_fault_events,
  count(*) filter (where relay2_chiller_vpp_on = true)::int as vpp_precool_events
from public.kitchen_kiosk_events
group by zone_code, site_profile, cooking_fuel;

grant select on public.v_epa_accessory_leakage to anon, authenticated;
grant select on public.v_epr_brand_recovery to anon, authenticated;
grant select on public.v_kiosk_smoke_cooling_summary to anon, authenticated;