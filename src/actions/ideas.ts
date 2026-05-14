"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createIdeaSchema, attachmentSchema } from "@/lib/schemas";
import { saveUploadedFile } from "@/lib/files";
import { mkdir } from "fs/promises";
import { join } from "path";

type ActionState = {
  success: boolean;
  errors?: Record<string, string[]>;
  data?: { ideaId: string };
};

export async function createIdea(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "SUBMITTER") {
    throw new Error("Unauthorized");
  }

  const raw = {
    title: formData.get("title"),
    description: formData.get("description"),
    category: formData.get("category"),
  };

  const parsed = createIdeaSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const fileField = formData.get("file");
  let fileData: { storedName: string; originalName: string; mimeType: string; size: number } | null = null;

  if (fileField instanceof File && fileField.size > 0) {
    const fileValidation = attachmentSchema.safeParse(fileField);
    if (!fileValidation.success) {
      return {
        success: false,
        errors: {
          file: fileValidation.error.errors.map((e) => e.message),
        },
      };
    }

    // Ensure uploads directory exists
    const uploadsDir = join(process.cwd(), "uploads");
    await mkdir(uploadsDir, { recursive: true });

    const { storedName } = await saveUploadedFile(fileField);
    fileData = {
      storedName,
      originalName: fileField.name,
      mimeType: fileField.type,
      size: fileField.size,
    };
  }

  const idea = await prisma.idea.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      status: "SUBMITTED",
      authorId: session.user.id,
      ...(fileData && {
        attachment: {
          create: {
            originalName: fileData.originalName,
            storedName: fileData.storedName,
            mimeType: fileData.mimeType,
            size: fileData.size,
          },
        },
      }),
    },
  });

  return { success: true, data: { ideaId: idea.id } };
}
