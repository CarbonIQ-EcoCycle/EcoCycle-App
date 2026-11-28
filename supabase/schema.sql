-- ============================================================
-- ECOCYCLE FULL SUPABASE SCHEMA (Paste & Run in SQL Editor)
-- ============================================================

-- 1. User Profiles & Roles (auto-populated on signup)
create table if not exists public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    role text not null default 'HOUSEHOLD_AUDITOR'
         check (role in ('HOUSEHOLD_AUDITOR', 'ROAMING_COLLECTOR', 'HUB_WEIGHBRIDGE', 'EPA_VIEWER')),
    zone_code text default 'UG_LEGON',
    created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
declare
    v_role text;
begin
    v_role := coalesce(new.raw_user_meta_data->>'role', 'HOUSEHOLD_AUDITOR');
    if v_role not in ('HOUSEHOLD_AUDITOR', 'ROAMING_COLLECTOR', 'HUB_WEIGHBRIDGE', 'EPA_VIEWER') then
        v_role := 'HOUSEHOLD_AUDITOR';
    end if;
    insert into public.profiles (id, role) values (new.id, v_role)
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- 2. Enums (Unified 11-Class Stream Split + Batch Lifecycle)
do $$ begin
    create type material_stream_enum as enum (
        'DOMESTIC_PLASTIC_PACKAGING',
        'CBAM_SCRAP_METAL',
        'E_WASTE',
        'ORGANIC_BSF',
        'NON_RECYCLABLE_RESIDUAL'
    );
exception when duplicate_object then null; end $$;

do $$ begin
    create type batch_status_enum as enum (
        'OPEN',
        'IN_TRANSIT',
        'VERIFIED',
        'DISCREPANCY_REVIEW'
    );
exception when duplicate_object then null; end $$;

-- 3. Collector Batches (Manifest Parent)
create table if not exists public.collector_batches (
    batch_uuid           uuid primary key,
    collector_id         uuid not null references auth.users(id),
    material_stream      material_stream_enum not null
                         check (material_stream <> 'NON_RECYCLABLE_RESIDUAL'),
    zone_code            text not null,
    status               batch_status_enum not null default 'OPEN',
    est_total_weight_kg  numeric(10, 2) not null default 0.00 check (est_total_weight_kg >= 0),
    verified_batch_kg    numeric(10, 2) check (verified_batch_kg >= 0),
    discrepancy_pct      numeric(6, 2),
    hub_id               uuid references auth.users(id),
    hub_verified_at      timestamptz,
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now()
);

create index if not exists idx_batches_collector_status on public.collector_batches (collector_id, status);
create index if not exists idx_batches_stream on public.collector_batches (material_stream);

-- 4. Waste Events (Child Pickups + Transition Audits)
create table if not exists public.waste_events (
    event_uuid            uuid primary key,
    reporter_id           uuid references auth.users(id),
    batch_uuid            uuid references public.collector_batches(batch_uuid) on delete set null,
    material_class        text not null,
    material_stream       material_stream_enum not null,
    zone_code             text not null,
    est_weight_kg         numeric(10, 2) not null default 0.00 check (est_weight_kg >= 0),
    dispatchable          boolean not null default false,
    surcharge_bucket      text,
    thermal_integrity     text,
    i_gate_confirmed      boolean not null default false,
    i_hub_verified        boolean not null default false,
    allocated_verified_kg numeric(10, 2),
    created_at            timestamptz not null default now(),
    constraint chk_dispatchable_for_batch
        check (batch_uuid is null or dispatchable = true)
);

create index if not exists idx_waste_events_batch on public.waste_events (batch_uuid);
create index if not exists idx_waste_events_zone_class on public.waste_events (zone_code, material_class);

-- 5. Stream Homogeneity Guard (No Plastics in CBAM Metal Batches)
create or replace function public.enforce_batch_stream_match()
returns trigger language plpgsql as $$
declare
    v_batch_stream material_stream_enum;
    v_batch_status batch_status_enum;
begin
    if new.batch_uuid is not null then
        select material_stream, status
          into v_batch_stream, v_batch_status
          from public.collector_batches
         where batch_uuid = new.batch_uuid;

        if v_batch_stream is distinct from new.material_stream then
            raise exception 'Stream mismatch: cannot attach % event to % batch',
                new.material_stream, v_batch_stream;
        end if;

        if v_batch_status in ('VERIFIED', 'DISCREPANCY_REVIEW') then
            raise exception 'Batch % is already locked at status %',
                new.batch_uuid, v_batch_status;
        end if;
    end if;
    return new;
end;
$$;

drop trigger if exists trg_enforce_batch_stream_match on public.waste_events;
create trigger trg_enforce_batch_stream_match
before insert or update of batch_uuid, material_stream on public.waste_events
for each row execute function public.enforce_batch_stream_match();

-- 6. Atomic Stage-2 Hub Weighbridge RPC (±15% Mass-Balance Check)
create or replace function public.verify_collector_batch(
    p_batch_uuid uuid,
    p_verified_batch_kg numeric,
    p_tolerance_pct numeric default 15.0
)
returns batch_status_enum
language plpgsql
security definer
as $$
declare
    v_est_sum    numeric(10, 2);
    v_disc_pct   numeric(6, 2);
    v_new_status batch_status_enum;
begin
    if not exists (
        select 1 from public.profiles
         where id = auth.uid() and role = 'HUB_WEIGHBRIDGE'
    ) then
        raise exception 'Unauthorized: only HUB_WEIGHBRIDGE accounts can verify batches';
    end if;

    select coalesce(sum(est_weight_kg), 0)
      into v_est_sum
      from public.waste_events
     where batch_uuid = p_batch_uuid
       and i_gate_confirmed = true;

    if v_est_sum <= 0 then
        raise exception 'No gate-confirmed pickups found for batch %', p_batch_uuid;
    end if;

    v_disc_pct := round((abs(p_verified_batch_kg - v_est_sum) / v_est_sum) * 100.0, 2);
    v_new_status := case when v_disc_pct <= p_tolerance_pct then 'VERIFIED' else 'DISCREPANCY_REVIEW' end;

    update public.collector_batches
       set est_total_weight_kg = v_est_sum,
           verified_batch_kg   = p_verified_batch_kg,
           discrepancy_pct     = v_disc_pct,
           status              = v_new_status,
           hub_id              = auth.uid(),
           hub_verified_at     = now(),
           updated_at          = now()
     where batch_uuid = p_batch_uuid;

    if v_new_status = 'VERIFIED' then
        update public.waste_events
           set i_hub_verified        = true,
               allocated_verified_kg = round((est_weight_kg / v_est_sum) * p_verified_batch_kg, 2)
         where batch_uuid = p_batch_uuid
           and i_gate_confirmed = true;
    end if;

    return v_new_status;
end;
$$;

-- 7. Stationary ESP32 Air-Quality Nodes (PMS5003 + BME280/SHT31)
-- Provisional linear RH calibration coefficients pending 48-72h EPA/UG Physics co-location
create table if not exists public.devices (
    device_id       text primary key,
    zone_code       text not null,
    key_hash_sha256 text not null,
    cal_a           numeric(8, 4) not null default 0.7200,
    cal_b           numeric(8, 4) not null default -0.0800,
    cal_c           numeric(8, 4) not null default 2.5000,
    active          boolean not null default true,
    created_at      timestamptz not null default now()
);

create table if not exists public.air_readings (
    event_uuid   uuid primary key, -- Deterministic ESP32 flash ID for idempotent replay
    device_id    text not null references public.devices(device_id),
    zone_code    text not null,
    pm25_raw     numeric(8, 2) not null,
    rh_pct       numeric(5, 2) not null,
    temp_c       numeric(5, 2) not null,
    pm25_cal     numeric(8, 2) not null,
    recorded_at  timestamptz not null default now()
);

create index if not exists idx_air_readings_zone_time on public.air_readings (zone_code, recorded_at desc);

-- 8. Row-Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.collector_batches enable row level security;
alter table public.waste_events enable row level security;
alter table public.devices enable row level security;
alter table public.air_readings enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
for select using (auth.uid() = id);

drop policy if exists "Collectors manage own open batches" on public.collector_batches;
create policy "Collectors manage own open batches" on public.collector_batches
for all
using (auth.uid() = collector_id)
with check (auth.uid() = collector_id and status in ('OPEN', 'IN_TRANSIT'));

drop policy if exists "Hub attendants view incoming batches" on public.collector_batches;
create policy "Hub attendants view incoming batches" on public.collector_batches
for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'HUB_WEIGHBRIDGE')
);

-- Zero-signup QR scan support on campus (cannot self-verify or alter batches)
drop policy if exists "Anyone can insert initial scan" on public.waste_events;
create policy "Anyone can insert initial scan" on public.waste_events
for insert with check (
    batch_uuid is null and i_gate_confirmed = false and i_hub_verified = false
);

drop policy if exists "Authenticated users read waste events" on public.waste_events;
create policy "Authenticated users read waste events" on public.waste_events
for select using (auth.role() = 'authenticated');

drop policy if exists "Collectors attach and gate-confirm pickups" on public.waste_events;
create policy "Collectors attach and gate-confirm pickups" on public.waste_events
for update
using (auth.role() = 'authenticated' and i_hub_verified = false)
with check (i_hub_verified = false);

-- 9. Read-Only PII-Free Policy & Physics Views (Zero vendor/user identities)
create or replace view public.v_legon_packaging_mix as
select
    zone_code,
    material_stream,
    material_class,
    count(*)::int as total_scans,
    count(*) filter (where surcharge_bucket = 'LOW')::int as surcharge_low_cnt,
    count(*) filter (where surcharge_bucket = 'HIGH')::int as surcharge_high_cnt,
    count(*) filter (where thermal_integrity = 'SOFTENED_OR_LEAKED')::int as thermal_fail_cnt,
    coalesce(sum(est_weight_kg), 0)::numeric(10,2) as total_est_kg,
    coalesce(sum(allocated_verified_kg) filter (where i_hub_verified), 0)::numeric(10,2) as total_verified_kg
from public.waste_events
group by zone_code, material_stream, material_class;

create or replace view public.v_batch_audit_summary as
select
    left(batch_uuid::text, 8) as batch_short_id,
    material_stream,
    zone_code,
    status,
    est_total_weight_kg,
    verified_batch_kg,
    discrepancy_pct,
    hub_verified_at,
    created_at
from public.collector_batches
order by created_at desc
limit 50;

create or replace view public.v_legon_air_hourly as
select
    date_trunc('hour', recorded_at) as hour_utc,
    zone_code,
    device_id,
    round(avg(pm25_raw), 2) as avg_pm25_raw,
    round(avg(pm25_cal), 2) as avg_pm25_cal,
    round(avg(rh_pct), 1) as avg_rh_pct,
    round(avg(temp_c), 1) as avg_temp_c,
    count(*)::int as sample_count
from public.air_readings
group by 1, 2, 3
order by 1 desc
limit 168;

grant select on public.v_legon_packaging_mix to anon, authenticated;
grant select on public.v_batch_audit_summary to anon, authenticated;
grant select on public.v_legon_air_hourly to anon, authenticated;
