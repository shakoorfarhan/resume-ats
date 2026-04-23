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
  outputStoragePath: text("output_storage_path").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type ReferenceResume = typeof referenceResumes.$inferSelect;
export type TailoringRecord = typeof tailoringRecords.$inferSelect;
