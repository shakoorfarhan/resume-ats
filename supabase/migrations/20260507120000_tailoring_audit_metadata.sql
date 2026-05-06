alter table "tailoring_record"
  add column if not exists "job_description_sha256" text,
  add column if not exists "llm_provider" text,
  add column if not exists "llm_model" text,
  add column if not exists "document_metrics" jsonb,
  add column if not exists "review_flags" jsonb;

update "tailoring_record"
set
  "job_description_sha256" = encode(digest("job_description", 'sha256'), 'hex'),
  "llm_provider" = 'unknown',
  "llm_model" = 'unknown',
  "document_metrics" = '{"before":{"charCount":0,"paragraphCount":0},"after":{"charCount":0,"paragraphCount":0}}'::jsonb,
  "review_flags" = '{"unknownProperNouns":[]}'::jsonb
where
  "job_description_sha256" is null
  or "llm_provider" is null
  or "llm_model" is null
  or "document_metrics" is null
  or "review_flags" is null;

alter table "tailoring_record"
  alter column "job_description_sha256" set not null,
  alter column "llm_provider" set not null,
  alter column "llm_model" set not null,
  alter column "document_metrics" set not null,
  alter column "review_flags" set not null;

create index if not exists "tailoring_record_job_description_sha256_idx"
  on "tailoring_record" ("job_description_sha256");
