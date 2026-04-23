import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, tailoringRecords } from "@/db";
import { docxBufferToPdfBuffer } from "@/lib/pdf/docx-to-pdf";
import { readObject } from "@/lib/storage";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await ctx.params;
    const format = new URL(req.url).searchParams.get("format")?.toLowerCase() ?? "docx";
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

    if (format === "pdf") {
      const pdfBytes = await docxBufferToPdfBuffer(bytes);
      return new NextResponse(new Uint8Array(pdfBytes), {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": `attachment; filename="tailored-${id}.pdf"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const filename = `tailored-${id}.docx`;
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Download failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
