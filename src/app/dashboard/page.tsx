import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb, referenceResumes, tailoringRecords } from "@/db";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let rows:
    | {
        id: string;
        referenceId: string;
        jobDescription: string;
        outputStoragePath: string;
        createdAt: Date;
        referenceName: string;
      }[]
    | null = null;
  let error: string | null = null;

  try {
    const db = getDb();
    rows = await db
      .select({
        id: tailoringRecords.id,
        referenceId: tailoringRecords.referenceId,
        jobDescription: tailoringRecords.jobDescription,
        outputStoragePath: tailoringRecords.outputStoragePath,
        createdAt: tailoringRecords.createdAt,
        referenceName: referenceResumes.name,
      })
      .from(tailoringRecords)
      .innerJoin(
        referenceResumes,
        eq(tailoringRecords.referenceId, referenceResumes.id),
      )
      .orderBy(desc(tailoringRecords.createdAt));
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load dashboard";
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-12">
      <header className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">Dashboard</h1>
          <p className="mt-2 text-sm text-zinc-600">
            Each row links the job description you provided to the generated Word file.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-blue-700 hover:text-blue-800"
          href="/"
        >
          Back to tailor
        </Link>
      </header>

      {error ? (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
          {error}
        </div>
      ) : null}

      {!error && rows && rows.length === 0 ? (
        <p className="text-sm text-zinc-600">No tailoring runs yet.</p>
      ) : null}

      {!error && rows && rows.length > 0 ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-sm">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-zinc-50 text-xs font-semibold uppercase tracking-wide text-zinc-600">
              <tr>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Job description</th>
                <th className="px-4 py-3">Preview</th>
                <th className="px-4 py-3">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {rows.map((r) => (
                <tr key={r.id} className="align-top">
                  <td className="px-4 py-3 text-zinc-800">
                    {r.createdAt.toISOString().slice(0, 19).replace("T", " ")}
                  </td>
                  <td className="px-4 py-3 text-zinc-900">{r.referenceName}</td>
                  <td className="px-4 py-3 text-zinc-700">
                    <div className="line-clamp-4 whitespace-pre-wrap">{r.jobDescription}</div>
                  </td>
                  <td className="px-4 py-3">
                    <a
                      className="font-medium text-blue-700 hover:text-blue-800"
                      href={`/api/tailor/${r.id}/preview`}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open preview
                    </a>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-col gap-1">
                      <a
                        className="font-medium text-blue-700 hover:text-blue-800"
                        href={`/api/tailor/${r.id}/download`}
                      >
                        tailored-{r.id}.docx
                      </a>
                      <a
                        className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
                        href={`/api/tailor/${r.id}/download?format=pdf`}
                      >
                        tailored-{r.id}.pdf
                      </a>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
