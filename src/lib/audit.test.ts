import { describe, expect, it } from "vitest";

import { buildTailoringAuditMetadata, sha256Hex } from "./audit";

describe("sha256Hex", () => {
  it("returns a stable hex digest", () => {
    expect(sha256Hex("backend role")).toBe(
      "c958d93328b491b2283c57128a8cc8a8c985ba86738ed4111d1f4b8330fdab67",
    );
  });
});

describe("buildTailoringAuditMetadata", () => {
  it("builds the audit summary stored with generated documents", () => {
    const audit = buildTailoringAuditMetadata({
      jobDescription: "Need TypeScript and Postgres.",
      before: { charCount: 100, paragraphCount: 4 },
      after: { charCount: 104, paragraphCount: 4 },
      unknownProperNouns: ["MadeUpDB"],
    });

    expect(audit.jobDescriptionSha256).toHaveLength(64);
    expect(audit.documentMetrics.after.charCount).toBe(104);
    expect(audit.reviewFlags.unknownProperNouns).toEqual(["MadeUpDB"]);
  });
});
