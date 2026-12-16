-- ============================================================================
-- 003_cbam_scrap_provenance.sql (Applied in ecocycle-prod Supabase SQL Editor)
-- Strictly isolates CBAM Secondary Scrap Metals from Plastic/Packaging streams
-- ============================================================================
create extension if not exists pgcrypto;

create table if not exists public.cbam_scrap_manifests (
  id uuid primary key default gen_random_uuid(),
  batch_uuid uuid not null unique references public.collector_batches(batch_uuid) on delete cascade,
  metal_category text not null check (metal_category in ('aluminium_scrap', 'ferrous_iron_steel_scrap')),
  scrap_origin_type text not null default 'post_consumer' check (scrap_origin_type in ('post_consumer', 'pre_consumer_industrial')),
  downstream_cn_code text not null check (downstream_cn_code in ('7601', '7604', '7606', '7206', '7207', '7214', '7308')),
  receiving_facility_name text not null,
  receiving_facility_country char(2) not null default 'GH',
  weighbridge_ticket_ref text not null,
  scale_calibration_date date,
  impurity_deduction_pct numeric(5,2) not null default 0.00 check (impurity_deduction_pct >= 0 and impurity_deduction_pct <= 50),
  net_verified_metal_kg numeric(10,2),
  record_sha256 text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.enforce_cbam_metal_only()
returns trigger
language plpgsql
security definer
as $$
declare
  v_batch record;
begin
  select batch_uuid, material_stream, status, verified_batch_kg, zone_code, hub_verified_at
  into v_batch
  from public.collector_batches
  where batch_uuid = new.batch_uuid;

  if not found then
    raise exception 'Parent collector_batch % not found', new.batch_uuid;
  end if;

  if v_batch.material_stream <> 'CBAM_SCRAP_METAL' then
    raise exception 'CBAM guard: batch % has stream %, only CBAM_SCRAP_METAL is permitted',
      new.batch_uuid, v_batch.material_stream;
  end if;

  if v_batch.verified_batch_kg is not null then
    new.net_verified_metal_kg := round(v_batch.verified_batch_kg * (1 - (new.impurity_deduction_pct / 100.0)), 2);
  end if;

  new.record_sha256 := encode(
    digest(
      coalesce(new.batch_uuid::text, '') || '|' ||
      coalesce(new.metal_category, '') || '|' ||
      coalesce(new.downstream_cn_code, '') || '|' ||
      coalesce(new.weighbridge_ticket_ref, '') || '|' ||
      coalesce(new.net_verified_metal_kg::text, '0') || '|' ||
      coalesce(v_batch.hub_verified_at::text, ''),
      'sha256'
    ),
    'hex'
  );

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_enforce_cbam_metal_only on public.cbam_scrap_manifests;
create trigger trg_enforce_cbam_metal_only
  before insert or update on public.cbam_scrap_manifests
  for each row execute function public.enforce_cbam_metal_only();

alter table public.cbam_scrap_manifests enable row level security;

drop policy if exists "Hub operators manage CBAM manifests" on public.cbam_scrap_manifests;
create policy "Hub operators manage CBAM manifests" on public.cbam_scrap_manifests
  for all
  using (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role in ('HUB_WEIGHBRIDGE', 'EPA_VIEWER')
    )
  )
  with check (
    exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.role = 'HUB_WEIGHBRIDGE'
    )
  );

create or replace view public.v_cbam_scrap_provenance as
select
  cb.batch_uuid,
  cb.zone_code as origin_zone_gh,
  m.metal_category,
  m.scrap_origin_type,
  m.downstream_cn_code,
  m.receiving_facility_name,
  m.receiving_facility_country,
  m.weighbridge_ticket_ref,
  m.scale_calibration_date,
  cb.est_total_weight_kg as collector_est_kg,
  cb.verified_batch_kg as gross_weighbridge_kg,
  m.impurity_deduction_pct,
  m.net_verified_metal_kg,
  cb.discrepancy_pct,
  cb.hub_verified_at,
  m.record_sha256,
  'PRE_AUDIT_CHAIN_OF_CUSTODY_ONLY_NOT_ACCREDITED_VERIFICATION'::text as compliance_boundary
from public.collector_batches cb
join public.cbam_scrap_manifests m on m.batch_uuid = cb.batch_uuid
where cb.material_stream = 'CBAM_SCRAP_METAL'
  and cb.status = 'VERIFIED';

grant select on public.v_cbam_scrap_provenance to anon, authenticated;
