import { z } from "zod";
import { Category, IdeaStatus } from "@prisma/client";

export const registerSchema = z.object({
  fullName: z.string().min(1, "Full name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const createIdeaSchema = z.object({
  title: z
    .string()
    .min(5, "Title must be at least 5 characters")
    .max(120, "Title must be at most 120 characters"),
  description: z
    .string()
    .min(20, "Description must be at least 20 characters")
    .max(5000, "Description must be at most 5000 characters"),
  category: z.nativeEnum(Category, { message: "Invalid category" }),
});

export const attachmentSchema = z
  .instanceof(File)
  .refine((file) => file.size <= 10 * 1024 * 1024, {
    message: "File size must be at most 10 MB",
  })
  .refine(
    (file) =>
      [
        "application/pdf",
        "image/png",
        "image/jpeg",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      ].includes(file.type),
    { message: "File type not allowed. Allowed: PDF, PNG, JPEG, DOCX, PPTX" }
  );

export const transitionStatusSchema = z
  .object({
    ideaId: z.string().min(1, "Idea ID is required"),
    newStatus: z.nativeEnum(IdeaStatus, { message: "Invalid status" }),
    feedback: z.string().optional(),
  })
  .superRefine((data, ctx) => {
    if (
      (data.newStatus === IdeaStatus.ACCEPTED ||
        data.newStatus === IdeaStatus.REJECTED) &&
      (!data.feedback || data.feedback.trim().length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Feedback is required when accepting or rejecting an idea",
        path: ["feedback"],
      });
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type CreateIdeaInput = z.infer<typeof createIdeaSchema>;
export type TransitionStatusInput = z.infer<typeof transitionStatusSchema>;
