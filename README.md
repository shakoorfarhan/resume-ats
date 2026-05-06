# Resume ATS

Next.js resume tailoring tool that stores reference resumes, accepts target job descriptions, asks an LLM for constrained paragraph replacements, and exports a tailored resume as Word or PDF. The system is designed to preserve factual accuracy and reduce layout drift by editing paragraph text instead of regenerating an entire resume from scratch.

## Features

- Upload `.docx` or `.pdf` reference resumes.
- Extract paragraph snapshots and allowed resume lexicon.
- Tailor paragraph text for a job description with OpenAI or Groq.
- Validate replacement length and unknown proper-noun phrases.
- Store source and generated documents locally or in Supabase Storage.
- Preview tailored output in the browser.
- Download tailored resumes as `.docx` or generated `.pdf`.
- Includes unit tests for document policies, PDF text splitting, LLM provider ordering, and error handling.

## Tech Stack

- Next.js 16, React 19, TypeScript
- Drizzle ORM with PostgreSQL
- OpenAI SDK, Groq-compatible fallback
- Supabase Storage optional, local filesystem fallback
- docx, mammoth, pdf-parse, pdfkit
- Vitest

## Repository Structure

```text
src/app/                         App routes and API endpoints
src/app/api/reference/           Reference resume upload/list API
src/app/api/tailor/              Tailoring, preview, and download API
src/lib/docx/                    Word parsing, XML editing, and output helpers
src/lib/pdf/                     PDF extraction and generated PDF helpers
src/lib/llm/                     Provider selection and tailoring prompts
src/lib/storage.ts               Supabase or local file storage
src/db/                          Drizzle database schema and client
supabase/migrations/             SQL migrations
scripts/apply-migrations.mjs     Local migration runner
```

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run db:apply-schema
npm run dev
```

Open `http://localhost:3000`.

## Environment

Required:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/postgres
```

At least one LLM provider is required:

```env
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini

GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile

LLM_PROVIDER=auto
```

Optional Supabase Storage:

```env
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_STORAGE_BUCKET=resumes
```

Without Supabase Storage, uploaded/generated files are stored under `./data/uploads`, which is ignored by git.

## Useful Commands

```bash
npm run dev              # start local development
npm run build            # production build
npm run lint             # lint source files
npm run test             # run Vitest tests
npm run db:generate      # generate Drizzle migrations
npm run db:migrate       # run Drizzle migrations
npm run db:apply-schema  # apply SQL files from supabase/migrations
```

## Engineering Notes

- [Architecture](docs/architecture.md) describes the resume generation pipeline, data boundaries, and trust controls.
- [Engineering Decisions](docs/engineering-decisions.md) explains the product and technical tradeoffs behind constrained LLM editing, validation, provider fallback, and audit logging.

## Maintenance Notes

- Keep `.env.example` current when provider, storage, or database settings change.
- Add tests for every new document transformation rule.
- Keep LLM prompts strict: no invented employers, technologies, dates, degrees, or metrics.
- Review generated files manually before trusting output in a real job application.
