import { createHash } from "crypto";

export type DocumentStats = {
  charCount: number;
  paragraphCount: number;
};

export type TailoringAuditMetadata = {
  jobDescriptionSha256: string;
  documentMetrics: {
    before: DocumentStats;
    after: DocumentStats;
  };
  reviewFlags: {
    unknownProperNouns: string[];
  };
};

export function sha256Hex(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function buildTailoringAuditMetadata(input: {
  jobDescription: string;
  before: DocumentStats;
  after: DocumentStats;
  unknownProperNouns: string[];
}): TailoringAuditMetadata {
  return {
    jobDescriptionSha256: sha256Hex(input.jobDescription),
    documentMetrics: {
      before: input.before,
      after: input.after,
    },
    reviewFlags: {
      unknownProperNouns: input.unknownProperNouns,
    },
  };
}
