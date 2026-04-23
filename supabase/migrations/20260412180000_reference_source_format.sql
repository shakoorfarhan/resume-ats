alter table "reference_resume"
add column if not exists "source_format" text not null default 'docx';
