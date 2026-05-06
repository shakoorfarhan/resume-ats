# Architecture

Resume ATS is a controlled document generation workflow. The system accepts a reference resume, extracts an editable paragraph model, asks an LLM for constrained replacements, validates those replacements, then stores a generated document and audit metadata.

## System Flow

```mermaid
flowchart TD
  A["Reference resume upload"] --> B["Parse DOCX/PDF paragraphs"]
  B --> C["Extract allowed resume lexicon"]
  C --> D["Store source document and metadata"]
  D --> E["Tailoring request with job description"]
  E --> F["LLM provider selection"]
  F --> G["Paragraph replacement JSON"]
  G --> H["Replacement policy validation"]
  H --> I["DOCX generation"]
  I --> J["Document metrics and proper-noun review"]
  J --> K["Store tailored document"]
  K --> L["Persist tailoring audit record"]
  L --> M["Preview/download API"]
```

## Core Boundaries

- `src/app/api/reference` handles source resume intake and reference metadata.
- `src/app/api/tailor` owns the generation transaction: retrieve source, request replacements, validate output, write the document, and persist the audit record.
- `src/lib/docx` owns Word-specific parsing, text replacement, XML handling, and generated document construction.
- `src/lib/pdf` owns PDF text extraction and PDF-to-paragraph conversion.
- `src/lib/llm` owns provider selection, prompts, model calls, fallback behavior, and response parsing.
- `src/lib/audit.ts` owns stable audit metadata derived from a successful generation.
- `src/db/schema.ts` defines the persisted reference resumes and tailoring records.

## Data Model

`reference_resume` stores the source document location, parsed lexicon, source format, and creation timestamp.

`tailoring_record` stores the generated output location and the operational audit trail:

- source reference id
- original job description
- SHA-256 hash of the job description
- LLM provider and model used
- before/after document metrics
- review flags such as unknown proper-noun phrases
- creation timestamp

The hash gives operators a stable way to compare repeated requests without relying only on free-form job description text. The provider/model fields make generated outputs explainable when multiple LLM providers are configured.

## Trust Controls

The generation path is intentionally conservative:

- The LLM edits paragraph text instead of regenerating the whole resume.
- The prompt forbids invented employers, dates, degrees, metrics, responsibilities, and unapproved technologies.
- Replacement validation limits paragraph growth to reduce layout drift.
- DOCX output metrics compare before and after character and paragraph counts.
- Proper-noun review flags likely invented phrases for manual inspection.
- Generated records capture the provider/model and validation summary for later review.

## Runtime Dependencies

- PostgreSQL stores metadata through Drizzle.
- Supabase Storage can store source/generated files when configured.
- Local filesystem storage is used as a development fallback.
- OpenAI and Groq-compatible providers are supported through provider selection in `src/lib/llm/providers.ts`.
