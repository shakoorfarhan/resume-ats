const SECTION_STOP = /^(experience|education|employment|work history|projects?|summary|profile|objective|certifications?)\b/i;

/**
 * Builds an allow-list of phrases and tokens that may appear in tailored copy.
 * Everything should come from the uploaded resume text (no invented stack).
 */
export function extractAllowedLexicon(resumePlainText: string): string[] {
  const lines = resumePlainText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const skillsIdx = lines.findIndex((l) =>
    /^(technical )?skills?:?$/i.test(l),
  );

  const sectionLines: string[] = [];
  if (skillsIdx >= 0) {
    for (let i = skillsIdx + 1; i < lines.length; i++) {
      const line = lines[i]!;
      if (SECTION_STOP.test(line)) break;
      sectionLines.push(line);
    }
  }

  const fromSkills = sectionLines.flatMap((line) =>
    line
      .split(/[,|·•;/]/)
      .map((s) => s.trim())
      .filter(Boolean),
  );

  const tokenMatches =
    resumePlainText.match(
      /\b(?:[A-Za-z][A-Za-z0-9+#.]*(?:\/[A-Za-z0-9+#.]*)?)\b/g,
    ) ?? [];

  const merged = new Set<string>([...fromSkills, ...tokenMatches]);
  return [...merged].sort((a, b) => b.length - a.length);
}

const COMMON_TITLE_WORDS = new Set(
  [
    "The",
    "And",
    "For",
    "With",
    "From",
    "Into",
    "Using",
    "Based",
    "Senior",
    "Lead",
    "Staff",
    "Software",
    "Engineer",
    "Developer",
    "Manager",
    "Company",
    "University",
    "College",
    "City",
    "State",
    "Remote",
    "Present",
    "We",
    "Our",
    "My",
  ].map((w) => w.toLowerCase()),
);

/**
 * Flags capitalised phrases that do not appear in the original resume text.
 * This is a lightweight guardrail; it reduces but cannot eliminate all hallucinations.
 */
export function findUnknownProperNounPhrases(
  tailoredText: string,
  originalResumeText: string,
): string[] {
  const originalLower = originalResumeText.toLowerCase();
  const candidates =
    tailoredText.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3}\b/g) ?? [];

  const unknown: string[] = [];
  for (const phrase of candidates) {
    const key = phrase.toLowerCase();
    if (COMMON_TITLE_WORDS.has(key)) continue;
    if (originalLower.includes(key)) continue;
    unknown.push(phrase);
  }
  return [...new Set(unknown)];
}
