import pdfParse from "pdf-parse";

import type { ParagraphSnapshot } from "@/lib/llm/tailor";

import { textToParagraphSnapshots } from "./text-blocks";

export { textToParagraphSnapshots } from "./text-blocks";

export async function extractParagraphSnapshotsFromPdf(
  buffer: Buffer,
): Promise<ParagraphSnapshot[]> {
  const data = await pdfParse(buffer);
  return textToParagraphSnapshots(data.text ?? "");
}
