"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { transitionStatusSchema } from "@/lib/schemas";
import { IdeaStatus } from "@prisma/client";

type ActionState = {
  success: boolean;
  errors?: Record<string, string[]>;
};

export async function transitionStatus(
  _prevState: ActionState,
  formData: FormData
): Promise<ActionState> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    throw new Error("Unauthorized");
  }

  const raw = {
    ideaId: formData.get("ideaId"),
    newStatus: formData.get("newStatus"),
    feedback: formData.get("feedback") || undefined,
  };

  const parsed = transitionStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const { ideaId, newStatus, feedback } = parsed.data;

  const idea = await prisma.idea.findUnique({
    where: { id: ideaId },
    select: { status: true },
  });

  if (!idea) {
    return {
      success: false,
      errors: { ideaId: ["Idea not found"] },
    };
  }

  const terminalStatuses: IdeaStatus[] = [IdeaStatus.ACCEPTED, IdeaStatus.REJECTED];
  if (terminalStatuses.includes(idea.status)) {
    return {
      success: false,
      errors: { newStatus: ["Cannot transition a terminal idea"] },
    };
  }

  await prisma.$transaction([
    prisma.idea.update({
      where: { id: ideaId },
      data: { status: newStatus },
    }),
    prisma.evaluationHistory.create({
      data: {
        ideaId,
        evaluatorId: session.user.id,
        previousStatus: idea.status,
        newStatus,
        feedback: feedback ?? null,
      },
    }),
  ]);

  return { success: true };
}
