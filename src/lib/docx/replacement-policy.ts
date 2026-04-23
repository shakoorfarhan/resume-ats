/** Max growth vs original paragraph length (layout is fixed in the Word file). */
export const PER_PARAGRAPH_MAX_RATIO = 1.06;
/** Max growth for full resume plain text after merging replacements. */
export const MERGED_PLAIN_MAX_RATIO = 1.06;
/** Max growth after OOXML round-trip (second guard in tailor route). */
export const DOCX_OUTPUT_MAX_RATIO = 1.06;

/**
 * Word keeps fonts/runs in the same paragraph; literal newlines inside `w:t` do not match
 * normal Word line breaks and often blow pagination. Collapse to a single line of spaces.
 */
export function sanitizeReplacementPlainTextForDocx(value: string): string {
  return value
    .replace(/\r\n|\r|\n/g, " ")
    .replace(/[\t\f\v\u00a0]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function maxReplacementCharsForOriginalLength(origLen: number, ratio = PER_PARAGRAPH_MAX_RATIO): number {
  if (origLen <= 0) return 400;
  if (origLen <= 4) return 160;
  return Math.ceil(origLen * ratio) + 6;
}

export type ParagraphLike = { index: number; text: string };

export function normalizeAndValidateReplacements(
  paragraphs: ParagraphLike[],
  replacements: Record<number, string>,
): { ok: true; map: Record<number, string> } | { ok: false; error: string } {
  const map: Record<number, string> = {};

  for (const [key, raw] of Object.entries(replacements)) {
    const idx = Number(key);
    if (!Number.isInteger(idx) || idx < 0 || idx >= paragraphs.length) continue;
    const orig = paragraphs[idx]!.text;
    const sanitized = sanitizeReplacementPlainTextForDocx(String(raw));
    const maxLen = maxReplacementCharsForOriginalLength(orig.length);
    if (sanitized.length > maxLen) {
      return {
        ok: false,
        error: `Paragraph ${idx} would grow from ${orig.length} to ${sanitized.length} characters (limit about ${maxLen} to keep the same layout). Click generate again, or shorten the job description.`,
      };
    }
    map[idx] = sanitized;
  }

  const beforeLen = paragraphs.map((p) => p.text).join("\n").length;
  const afterLen = paragraphs
    .map((p) => (map[p.index] !== undefined ? map[p.index]! : p.text))
    .join("\n").length;
  const mergedMax = Math.ceil(beforeLen * MERGED_PLAIN_MAX_RATIO) + 12;
  if (afterLen > mergedMax) {
    return {
      ok: false,
      error: `Total resume text would grow from ${beforeLen} to ${afterLen} characters (limit about ${mergedMax}). The template cannot expand to extra pages—try generate again or a shorter job description.`,
    };
  }

  return { ok: true, map };
}

export function paragraphLinesWithLengthBudget(paragraphs: ParagraphLike[]): string {
  return paragraphs
    .map((p) => {
      const maxChars = maxReplacementCharsForOriginalLength(p.text.length);
      const line = p.text.replace(/\s+/g, " ").trim();
      return `${p.index} (about ${p.text.length} chars now; keep replacement ≤ ${maxChars} chars, one line, no line breaks): ${line}`;
    })
    .join("\n");
}
