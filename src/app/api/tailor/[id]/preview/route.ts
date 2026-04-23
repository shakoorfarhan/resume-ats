import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, tailoringRecords } from "@/db";
import { convertDocxBufferToHtml } from "@/lib/docx/docx-to-html";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

function wrapPreviewDocument(bodyHtml: string) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Tailored resume preview</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, sans-serif; line-height: 1.55; color: #18181b; max-width: 720px; margin: 0 auto; padding: 24px; }
    p { margin: 0 0 0.65em; }
    ul, ol { margin: 0 0 0.65em 1.2em; padding: 0; }
    table { border-collapse: collapse; width: 100%; margin: 0.5em 0; font-size: 0.95em; }
    td, th { border: 1px solid #e4e4e7; padding: 6px 8px; vertical-align: top; }
  </style>
</head>
<body>${bodyHtml}</body>
</html>`;
}

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const db = getDb();
    const [row] = await db
      .select()
      .from(tailoringRecords)
      .where(eq(tailoringRecords.id, id))
      .limit(1);
    if (!row) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const bytes = await readObject(row.outputStoragePath);
    const fragment = await convertDocxBufferToHtml(bytes);
    const html = wrapPreviewDocument(fragment);

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Preview failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
