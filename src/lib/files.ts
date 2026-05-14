import { writeFile } from "fs/promises";
import { join } from "path";
import { v4 as uuidv4 } from "uuid";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

export async function saveUploadedFile(
  file: File
): Promise<{ storedName: string; uuid: string }> {
  const ext = file.name.split(".").pop() ?? "";
  const uuid = uuidv4();
  const storedName = ext ? `${uuid}.${ext}` : uuid;
  const uploadsDir = join(process.cwd(), "uploads");

  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(join(uploadsDir, storedName), buffer);

  return { storedName, uuid };
}

export function getFilePath(storedName: string): string {
  return join(process.cwd(), "uploads", storedName);
}
