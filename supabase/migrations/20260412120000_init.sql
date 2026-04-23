create extension if not exists "pgcrypto";

create table if not exists "reference_resume" (
  "id" uuid primary key default gen_random_uuid() not null,
  "name" text not null,
  "storage_path" text not null,
  "allowed_lexicon" jsonb not null,
  "source_format" text not null default 'docx',
  "created_at" timestamptz default now() not null
);

create table if not exists "tailoring_record" (
  "id" uuid primary key default gen_random_uuid() not null,
  "reference_id" uuid not null references "reference_resume" ("id") on delete cascade,
  "job_description" text not null,
  "output_storage_path" text not null,
  "created_at" timestamptz default now() not null
);

create index if not exists "tailoring_record_reference_id_idx" on "tailoring_record" ("reference_id");
create index if not exists "tailoring_record_created_at_idx" on "tailoring_record" ("created_at");
