import { desc } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, referenceResumes } from "@/db";
import { extractParagraphsFromDocx } from "@/lib/docx/docx-buffer";
import { extractAllowedLexicon } from "@/lib/lexicon";
import { extractParagraphSnapshotsFromPdf } from "@/lib/pdf/paragraphs";
import { detectReferenceUploadFormat } from "@/lib/reference-upload";
import { saveObject } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Missing file field" }, { status: 400 });
    }
    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json({ error: "Invalid file size" }, { status: 400 });
    }
    const name = String(form.get("name") ?? file.name ?? "resume.docx");
    const kind = detectReferenceUploadFormat(file, name);
    if (!kind) {
      return NextResponse.json(
        { error: "Upload a .docx or .pdf file." },
        { status: 400 },
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const paragraphs =
      kind.format === "docx"
        ? await extractParagraphsFromDocx(buffer)
        : await extractParagraphSnapshotsFromPdf(buffer);
    if (paragraphs.length === 0) {
      return NextResponse.json(
        {
          error:
            kind.format === "pdf"
              ? "No extractable text was found in this PDF (it may be scanned or image-only)."
              : "No paragraphs were found in this Word file.",
        },
        { status: 400 },
      );
    }
    const plain = paragraphs.map((p) => p.text).join("\n");
    const allowedLexicon = extractAllowedLexicon(plain);

    const id = crypto.randomUUID();
    const objectPath = `${id}/reference.${kind.storageSuffix}`;
    await saveObject(objectPath, buffer);

    const db = getDb();
    await db.insert(referenceResumes).values({
      id,
      name,
      storagePath: objectPath,
      sourceFormat: kind.format,
      allowedLexicon,
    });

    return NextResponse.json({
      id,
      name,
      sourceFormat: kind.format,
      paragraphCount: paragraphs.length,
      allowedLexiconCount: allowedLexicon.length,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: referenceResumes.id,
        name: referenceResumes.name,
        sourceFormat: referenceResumes.sourceFormat,
        createdAt: referenceResumes.createdAt,
        allowedLexicon: referenceResumes.allowedLexicon,
      })
      .from(referenceResumes)
      .orderBy(desc(referenceResumes.createdAt));

    return NextResponse.json({
      items: rows.map((r) => ({
        id: r.id,
        name: r.name,
        sourceFormat: r.sourceFormat,
        createdAt: r.createdAt,
        allowedLexiconCount: Array.isArray(r.allowedLexicon)
          ? r.allowedLexicon.length
          : 0,
      })),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list references";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
