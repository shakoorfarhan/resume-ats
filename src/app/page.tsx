"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

type ReferenceItem = {
  id: string;
  name: string;
  sourceFormat?: string;
  createdAt: string;
  allowedLexiconCount: number;
};

export default function Home() {
  const [references, setReferences] = useState<ReferenceItem[]>([]);
  const [referenceId, setReferenceId] = useState("");
  const [jobDescription, setJobDescription] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [lastDownloadId, setLastDownloadId] = useState<string | null>(null);

  const canTailor = useMemo(
    () => Boolean(referenceId.trim()) && Boolean(jobDescription.trim()) && !busy,
    [referenceId, jobDescription, busy],
  );

  useEffect(() => {
    void (async () => {
      try {
        await refreshReferences();
      } catch {
        // ignore until DATABASE_URL is configured
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load once on mount
  }, []);

  async function refreshReferences() {
    const res = await fetch("/api/reference", { cache: "no-store" });
    const json = (await res.json()) as { items?: ReferenceItem[]; error?: string };
    if (!res.ok) throw new Error(json.error ?? "Failed to load references");
    setReferences(json.items ?? []);
    if (!referenceId && json.items?.[0]?.id) setReferenceId(json.items[0].id);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12">
      <header className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Resume ATS
          </h1>
          <Link
            className="text-sm font-medium text-blue-700 hover:text-blue-800"
            href="/dashboard"
          >
            Dashboard
          </Link>
        </div>
        <p className="text-sm leading-6 text-zinc-600">
          Upload a <span className="font-medium">.docx</span> or <span className="font-medium">.pdf</span>{" "}
          resume, paste a job description, preview the tailored result, then download Word or
          PDF. For Word references, fonts and layout stay intact because only paragraph text is
          rewritten in the same file. For PDF references, text is extracted and a new Word layout
          is generated from the tailored copy.
        </p>
      </header>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900">1. Reference resume (.docx or .pdf)</h2>
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setMessage(null);
            try {
              const fd = new FormData(e.currentTarget);
              const res = await fetch("/api/reference", { method: "POST", body: fd });
              const json = await res.json();
              if (!res.ok) throw new Error(json.error ?? "Upload failed");
              const fmt =
                json.sourceFormat === "pdf"
                  ? "PDF"
                  : json.sourceFormat === "docx"
                    ? "Word"
                    : "file";
              setMessage(
                `Saved ${fmt} reference (${json.paragraphCount} paragraphs, ${json.allowedLexiconCount} lexicon entries).`,
              );
              setReferenceId(json.id);
              await refreshReferences();
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Upload failed");
            } finally {
              setBusy(false);
            }
          }}
        >
          <input
            className="text-sm text-zinc-800 file:mr-3 file:rounded-md file:border file:border-zinc-200 file:bg-zinc-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-zinc-900 hover:file:bg-zinc-100"
            name="file"
            type="file"
            accept=".docx,.pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/pdf"
            required
          />
          <input
            className="rounded-md border border-zinc-200 px-3 py-2 text-sm"
            name="name"
            placeholder="Display name (optional)"
          />
          <button
            className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={busy}
            type="submit"
          >
            Upload reference
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-zinc-900">2. Choose reference</h2>
          <button
            className="text-sm font-medium text-blue-700 hover:text-blue-800 disabled:opacity-50"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setMessage(null);
              try {
                await refreshReferences();
                setMessage("References refreshed.");
              } catch (err) {
                setMessage(err instanceof Error ? err.message : "Failed to refresh");
              } finally {
                setBusy(false);
              }
            }}
            type="button"
          >
            Refresh list
          </button>
        </div>

        <select
          className="mt-4 w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm"
          onChange={(e) => setReferenceId(e.target.value)}
          value={referenceId}
        >
          <option value="">Select a reference resume…</option>
          {references.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
              {r.sourceFormat === "pdf" ? " (PDF)" : r.sourceFormat === "docx" ? " (Word)" : ""}
            </option>
          ))}
        </select>
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-zinc-900">3. Job description</h2>
        <textarea
          className="mt-4 min-h-40 w-full rounded-md border border-zinc-200 px-3 py-2 text-sm leading-6"
          onChange={(e) => setJobDescription(e.target.value)}
          placeholder="Paste the job description here."
          value={jobDescription}
        />
        <button
          className="mt-4 inline-flex h-10 items-center justify-center rounded-md bg-blue-700 px-4 text-sm font-medium text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
          disabled={!canTailor}
          onClick={async () => {
            setBusy(true);
            setMessage(null);
            setLastDownloadId(null);
            try {
              const res = await fetch("/api/tailor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ referenceId, jobDescription }),
              });
              const json = await res.json();
              if (!res.ok) throw new Error(json.error ?? "Tailoring failed");
              setLastDownloadId(json.id);
              setMessage(
                `Tailored resume ready. Plain-text length ${json.metrics.after.charCount} chars (reference ${json.metrics.before.charCount}).`,
              );
            } catch (err) {
              setMessage(err instanceof Error ? err.message : "Tailoring failed");
            } finally {
              setBusy(false);
            }
          }}
          type="button"
        >
          Generate tailored resume
        </button>

        {lastDownloadId ? (
          <div className="mt-6 flex flex-col gap-4">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                Preview
              </h3>
              <iframe
                className="mt-2 h-[min(70vh,720px)] w-full rounded-md border border-zinc-200 bg-white"
                key={lastDownloadId}
                src={`/api/tailor/${lastDownloadId}/preview`}
                title="Tailored resume preview"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                className="inline-flex h-10 items-center justify-center rounded-md border border-zinc-200 bg-zinc-50 px-4 text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                href={`/api/tailor/${lastDownloadId}/download`}
              >
                Download Word
              </a>
              <a
                className="inline-flex h-10 items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800"
                href={`/api/tailor/${lastDownloadId}/download?format=pdf`}
              >
                Download PDF
              </a>
            </div>
          </div>
        ) : null}
      </section>

      {message ? (
        <p className="rounded-md border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-800">
          {message}
        </p>
      ) : null}
    </div>
  );
}
