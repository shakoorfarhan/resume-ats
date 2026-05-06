import {
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";

export const referenceResumes = pgTable("reference_resume", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  storagePath: text("storage_path").notNull(),
  /** `docx` preserves original layout; `pdf` is text-extracted then rebuilt as Word. */
  sourceFormat: text("source_format").notNull().default("docx"),
  allowedLexicon: jsonb("allowed_lexicon").$type<string[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const tailoringRecords = pgTable("tailoring_record", {
  id: uuid("id").defaultRandom().primaryKey(),
  referenceId: uuid("reference_id")
    .notNull()
    .references(() => referenceResumes.id, { onDelete: "cascade" }),
  jobDescription: text("job_description").notNull(),
  jobDescriptionSha256: text("job_description_sha256").notNull(),
  llmProvider: text("llm_provider").notNull(),
  llmModel: text("llm_model").notNull(),
  outputStoragePath: text("output_storage_path").notNull(),
  documentMetrics: jsonb("document_metrics")
    .$type<{
      before: { charCount: number; paragraphCount: number };
      after: { charCount: number; paragraphCount: number };
    }>()
    .notNull(),
  reviewFlags: jsonb("review_flags")
    .$type<{ unknownProperNouns: string[] }>()
    .notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ReferenceResume = typeof referenceResumes.$inferSelect;
export type TailoringRecord = typeof tailoringRecords.$inferSelect;
