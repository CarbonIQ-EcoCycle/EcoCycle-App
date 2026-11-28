-- Phase 2 Custom AI Dataset Bucket & Metadata Ledger (Zero User PII)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'training-dataset',
  'training-dataset',
  false,
  2097152,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create table if not exists public.ml_training_samples (
  event_uuid               uuid primary key,
  storage_path             text not null,
  ai_predicted_class       text,
  ai_confidence            numeric(5, 4),
  ai_model                 text,
  user_final_class         text not null,
  was_corrected            boolean not null default false,
  disambiguation_triggered boolean not null default false,
  zone_code                text,
  surcharge_bucket         text,
  thermal_integrity        text,
  created_at               timestamptz not null default now()
);

create index if not exists idx_ml_samples_class
  on public.ml_training_samples (user_final_class);

create index if not exists idx_ml_samples_corrected
  on public.ml_training_samples (was_corrected);

alter table public.ml_training_samples enable row level security;

create or replace view public.v_ml_dataset_progress as
select
  user_final_class,
  count(*)::int as sample_count,
  count(*) filter (where was_corrected)::int as human_corrections,
  round(avg(ai_confidence)::numeric, 3) as avg_ai_confidence
from public.ml_training_samples
group by user_final_class
order by sample_count desc;
