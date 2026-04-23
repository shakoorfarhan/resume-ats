import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const localRoot = path.join(process.cwd(), "data", "uploads");

function supabaseUrl(): string | undefined {
  return process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
}

function supabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl() &&
      (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY),
  );
}

function bucket(): string {
  return process.env.SUPABASE_STORAGE_BUCKET ?? "resumes";
}

function supabase(): SupabaseClient {
  const url = supabaseUrl();
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) {
    throw new Error("Supabase credentials are not configured");
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

async function ensureLocalDir(objectPath: string) {
  const dir = path.join(localRoot, path.dirname(objectPath));
  await mkdir(dir, { recursive: true });
}

export async function saveObject(objectPath: string, data: Buffer) {
  if (supabaseConfigured()) {
    const client = supabase();
    const { error } = await client.storage
      .from(bucket())
      .upload(objectPath, data, { upsert: true, contentType: blobContentType(objectPath) });
    if (error) throw error;
    return;
  }
  await ensureLocalDir(objectPath);
  await writeFile(path.join(localRoot, objectPath), data);
}

export async function readObject(objectPath: string): Promise<Buffer> {
  if (supabaseConfigured()) {
    const client = supabase();
    const { data, error } = await client.storage.from(bucket()).download(objectPath);
    if (error) throw error;
    const buf = Buffer.from(await data.arrayBuffer());
    return buf;
  }
  return readFile(path.join(localRoot, objectPath));
}

function blobContentType(objectPath: string): string {
  if (objectPath.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (objectPath.endsWith(".pdf")) {
    return "application/pdf";
  }
  return "application/octet-stream";
}
