# Engineering Decisions

## Keep Resume Generation Constrained

The system edits existing paragraphs instead of asking an LLM to create a complete resume. This keeps formatting stable, reduces hallucination risk, and makes validation practical because every change maps back to a known paragraph index.

## Treat LLM Output as Untrusted Input

LLM responses are parsed as JSON and validated before document generation. The replacement policy rejects excessive paragraph growth and sanitizes text for DOCX output. This prevents a model response from silently breaking layout or introducing unsupported structure.

## Preserve a Resume Lexicon

The reference resume produces an allowed lexicon that is passed into the tailoring prompt. The model is instructed not to introduce technologies, vendors, clouds, frameworks, or tools outside that allowed set. This is a product safety decision: a tailored resume should improve relevance without inventing qualifications.

## Store an Audit Trail for Every Generated Resume

Every successful generation writes operational metadata with the output record: job description hash, LLM provider, model, document metrics, and review flags. This supports debugging, repeatability, manual review, and interview discussion around responsible AI behavior.

## Support Provider Fallback Explicitly

Provider selection is centralized in `src/lib/llm/providers.ts`. `LLM_PROVIDER=auto` tries OpenAI first, then Groq on transient failures when both keys are configured. The generation record stores the provider and model that actually produced the output, so fallback behavior remains visible.

## Prefer Storage Abstraction Over Provider Lock-In

The app can store documents in Supabase Storage or a local filesystem fallback. That keeps local development simple while preserving a production path for durable object storage.

## Keep Document Logic Isolated

DOCX, PDF, LLM, storage, and database concerns live in separate modules. This makes the risky parts independently testable: document parsing can be tested without calling an LLM, and prompt/provider behavior can be tested without writing files.

## Current Tradeoffs

- Authentication and multi-user ownership are not yet modeled. For a production SaaS version, every reference and tailoring record should belong to a user or workspace.
- The audit trail stores the full job description plus a hash. A stricter privacy posture could retain only the hash and a redacted summary.
- The app validates generated text after the model responds, but it does not yet provide a human approval workflow before download.
- Background jobs would be appropriate once uploads or generation calls become slow enough to exceed request/response expectations.
