export type ReferenceSourceFormat = "docx" | "pdf";

export function detectReferenceUploadFormat(
  file: File,
  displayName: string,
): { format: ReferenceSourceFormat; storageSuffix: string } | null {
  const name = displayName.toLowerCase();
  const mime = (file.type || "").toLowerCase();
  if (name.endsWith(".pdf") || mime === "application/pdf") {
    return { format: "pdf", storageSuffix: "pdf" };
  }
  if (
    name.endsWith(".docx") ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return { format: "docx", storageSuffix: "docx" };
  }
  return null;
}
