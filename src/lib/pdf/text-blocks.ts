import type { ParagraphSnapshot } from "@/lib/llm/tailor";

/**
 * Heuristic split of PDF-extracted text into paragraph-sized chunks for the model.
 * Many PDFs flatten line breaks; we prefer blank-line blocks, then fall back to lines.
 */
export function textToParagraphSnapshots(raw: string): ParagraphSnapshot[] {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!normalized) return [];

  let blocks = normalized
    .split(/\n{2,}/)
    .map((b) => b.replace(/\n/g, " ").replace(/\s+/g, " ").trim())
    .filter(Boolean);

  if (blocks.length < 4) {
    blocks = normalized
      .split("\n")
      .map((b) => b.replace(/\s+/g, " ").trim())
      .filter(Boolean);
  }

  return blocks.map((text, index) => ({ index, text }));
}
