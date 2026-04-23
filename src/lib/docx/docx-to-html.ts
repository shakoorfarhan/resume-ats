import mammoth from "mammoth";

export async function convertDocxBufferToHtml(buffer: Buffer): Promise<string> {
  const { value } = await mammoth.convertToHtml({ buffer });
  return value;
}
