/**
 * Applies every `*.sql` file in `supabase/migrations/` in sorted order.
 * Loads `.env.local` then `.env` so DATABASE_URL matches Next.js.
 */
import { config } from "dotenv";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");

config({ path: path.join(root, ".env.local") });
config({ path: path.join(root, ".env") });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Add it to .env.local (same as the app uses).");
  process.exit(1);
}

const migrationsDir = path.join(root, "supabase", "migrations");
const sql = postgres(url, { max: 1 });

try {
  const files = (await readdir(migrationsDir))
    .filter((f) => f.endsWith(".sql"))
    .sort();
  if (files.length === 0) {
    console.error("No .sql files in", migrationsDir);
    process.exit(1);
  }
  for (const name of files) {
    const full = path.join(migrationsDir, name);
    const body = await readFile(full, "utf8");
    console.log("Applying", name);
    await sql.unsafe(body);
  }
  console.log("Migrations finished.");
} catch (e) {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
} finally {
  await sql.end({ timeout: 5 });
}
