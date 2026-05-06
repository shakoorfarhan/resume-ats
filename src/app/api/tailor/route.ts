import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, referenceResumes, tailoringRecords } from "@/db";
import { buildTailoringAuditMetadata } from "@/lib/audit";
import { buildDocxFromParagraphTexts } from "@/lib/docx/build-document";
import {
  docxPlainTextStats,
  extractParagraphsFromDocx,
  tailorDocxBuffer,
} from "@/lib/docx/docx-buffer";
import {
  DOCX_OUTPUT_MAX_RATIO,
  normalizeAndValidateReplacements,
  sanitizeReplacementPlainTextForDocx,
} from "@/lib/docx/replacement-policy";
import { findUnknownProperNounPhrases } from "@/lib/lexicon";
import { httpErrorFromOpenAi } from "@/lib/llm/openai-errors";
import { requestParagraphReplacementResult } from "@/lib/llm/tailor";
import { extractParagraphSnapshotsFromPdf } from "@/lib/pdf/paragraphs";
import { readObject, saveObject } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      referenceId?: string;
      jobDescription?: string;
    };
    const referenceId = body.referenceId?.trim();
    const jobDescription = body.jobDescription?.trim();
    if (!referenceId || !jobDescription) {
      return NextResponse.json(
        { error: "referenceId and jobDescription are required" },
        { status: 400 },
      );
    }

    const db = getDb();
    const [ref] = await db
      .select()
      .from(referenceResumes)
      .where(eq(referenceResumes.id, referenceId))
      .limit(1);
    if (!ref) {
      return NextResponse.json({ error: "Reference resume not found" }, { status: 404 });
    }

    const original = await readObject(ref.storagePath);
    const sourceFormat = ref.sourceFormat === "pdf" ? "pdf" : "docx";
    const paragraphs =
      sourceFormat === "pdf"
        ? await extractParagraphSnapshotsFromPdf(original)
        : await extractParagraphsFromDocx(original);
    if (paragraphs.length === 0) {
      return NextResponse.json(
        { error: "Reference resume has no extractable text to tailor." },
        { status: 400 },
      );
    }
    const originalPlain = paragraphs.map((p) => p.text).join("\n");
    const allowedTech = ref.allowedLexicon ?? [];

    const replacementResult = await requestParagraphReplacementResult({
      jobDescription,
      paragraphs,
      allowedTech,
      originalPlainText: originalPlain,
    });

    const checked = normalizeAndValidateReplacements(
      paragraphs,
      replacementResult.replacements,
    );
    if (!checked.ok) {
      return NextResponse.json({ error: checked.error }, { status: 422 });
    }
    const safeReplacements = checked.map;

    const tailored =
      sourceFormat === "pdf"
        ? await buildDocxFromParagraphTexts(
            paragraphs.map((p) =>
              safeReplacements[p.index] !== undefined
                ? safeReplacements[p.index]!
                : sanitizeReplacementPlainTextForDocx(p.text),
            ),
          )
        : await tailorDocxBuffer(original, safeReplacements);
    const before =
      sourceFormat === "pdf"
        ? { charCount: originalPlain.length, paragraphCount: paragraphs.length }
        : await docxPlainTextStats(original);
    const after = await docxPlainTextStats(tailored);
    if (after.charCount > Math.ceil(before.charCount * DOCX_OUTPUT_MAX_RATIO) + 16) {
      return NextResponse.json(
        {
          error:
            "Tailored file still grew too much after edits (layout is fixed). Try generate again, or shorten the job description so the model changes fewer or shorter phrases.",
          metrics: { before, after },
        },
        { status: 422 },
      );
    }

    const tailoredPlain = (await extractParagraphsFromDocx(tailored))
      .map((p) => p.text)
      .join("\n");
    const unknown = findUnknownProperNounPhrases(tailoredPlain, originalPlain);
    if (unknown.length > 6) {
      return NextResponse.json(
        {
          error:
            "Tailored copy introduced many new proper-noun phrases. Regenerate with a stricter model or review manually.",
          unknown,
        },
        { status: 422 },
      );
    }

    const recordId = crypto.randomUUID();
    const outputPath = `${referenceId}/tailored-${recordId}.docx`;
    await saveObject(outputPath, tailored);
    const audit = buildTailoringAuditMetadata({
      jobDescription,
      before,
      after,
      unknownProperNouns: unknown,
    });

    await db.insert(tailoringRecords).values({
      id: recordId,
      referenceId,
      jobDescription,
      jobDescriptionSha256: audit.jobDescriptionSha256,
      llmProvider: replacementResult.providerLabel,
      llmModel: replacementResult.model,
      outputStoragePath: outputPath,
      documentMetrics: audit.documentMetrics,
      reviewFlags: audit.reviewFlags,
    });

    return NextResponse.json({
      id: recordId,
      referenceId,
      outputPath,
      llm: {
        provider: replacementResult.providerLabel,
        model: replacementResult.model,
      },
      metrics: audit.documentMetrics,
      reviewFlags: audit.reviewFlags,
    });
  } catch (err) {
    const mapped = httpErrorFromOpenAi(err);
    return NextResponse.json({ error: mapped.message }, { status: mapped.status });
  }
}

export async function GET() {
  try {
    const db = getDb();
    const rows = await db
      .select({
        id: tailoringRecords.id,
        referenceId: tailoringRecords.referenceId,
        jobDescription: tailoringRecords.jobDescription,
        jobDescriptionSha256: tailoringRecords.jobDescriptionSha256,
        llmProvider: tailoringRecords.llmProvider,
        llmModel: tailoringRecords.llmModel,
        outputStoragePath: tailoringRecords.outputStoragePath,
        documentMetrics: tailoringRecords.documentMetrics,
        reviewFlags: tailoringRecords.reviewFlags,
        createdAt: tailoringRecords.createdAt,
        referenceName: referenceResumes.name,
      })
      .from(tailoringRecords)
      .innerJoin(
        referenceResumes,
        eq(tailoringRecords.referenceId, referenceResumes.id),
      )
      .orderBy(desc(tailoringRecords.createdAt));

    return NextResponse.json({ items: rows });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list records";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
