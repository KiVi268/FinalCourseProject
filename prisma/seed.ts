import { PrismaClient, IdeaStatus, Category } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const SEED_IDEA_SUBMITTED_ID = "11111111-1111-1111-1111-111111111111";
const SEED_IDEA_UNDER_REVIEW_ID = "22222222-2222-2222-2222-222222222222";
const SEED_IDEA_ACCEPTED_ID = "33333333-3333-3333-3333-333333333333";
const SEED_IDEA_REJECTED_ID = "44444444-4444-4444-4444-444444444444";

async function main() {
  const adminPasswordHash = await bcrypt.hash("Admin123!", 10);
  const demoPasswordHash = await bcrypt.hash("Demo1234!", 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@innovatepam.local" },
    update: {},
    create: {
      email: "admin@innovatepam.local",
      fullName: "Admin User",
      passwordHash: adminPasswordHash,
      role: "ADMIN",
    },
  });

  const submitter = await prisma.user.upsert({
    where: { email: "demo@innovatepam.local" },
    update: {},
    create: {
      email: "demo@innovatepam.local",
      fullName: "Demo Submitter",
      passwordHash: demoPasswordHash,
      role: "SUBMITTER",
    },
  });

  // Idea 1: SUBMITTED (no history)
  await prisma.idea.upsert({
    where: { id: SEED_IDEA_SUBMITTED_ID },
    update: {},
    create: {
      id: SEED_IDEA_SUBMITTED_ID,
      title: "Automate Onboarding Documentation",
      description:
        "Create a system that automatically generates and distributes onboarding documentation to new employees, reducing HR workload and improving the new hire experience significantly.",
      category: Category.PROCESS_IMPROVEMENT,
      status: IdeaStatus.SUBMITTED,
      authorId: submitter.id,
    },
  });

  // Idea 2: UNDER_REVIEW (one EvaluationHistory entry)
  await prisma.idea.upsert({
    where: { id: SEED_IDEA_UNDER_REVIEW_ID },
    update: {},
    create: {
      id: SEED_IDEA_UNDER_REVIEW_ID,
      title: "AI-Powered Code Review Assistant",
      description:
        "Develop an AI assistant integrated into our CI/CD pipeline that automatically reviews code for common issues, security vulnerabilities, and style violations before human review.",
      category: Category.TECHNICAL,
      status: IdeaStatus.UNDER_REVIEW,
      authorId: submitter.id,
    },
  });

  // Ensure history entry for UNDER_REVIEW idea exists
  const existingUnderReviewHistory = await prisma.evaluationHistory.findFirst({
    where: { ideaId: SEED_IDEA_UNDER_REVIEW_ID },
  });
  if (!existingUnderReviewHistory) {
    await prisma.evaluationHistory.create({
      data: {
        ideaId: SEED_IDEA_UNDER_REVIEW_ID,
        evaluatorId: admin.id,
        previousStatus: null,
        newStatus: IdeaStatus.UNDER_REVIEW,
        feedback: "Interesting idea, taking it under review.",
      },
    });
  }

  // Idea 3: ACCEPTED (two EvaluationHistory entries)
  await prisma.idea.upsert({
    where: { id: SEED_IDEA_ACCEPTED_ID },
    update: {},
    create: {
      id: SEED_IDEA_ACCEPTED_ID,
      title: "Client Dashboard for Project Transparency",
      description:
        "Build a self-service client dashboard that gives clients real-time visibility into project progress, deliverables, and team updates, reducing manual status reporting by 80%.",
      category: Category.CLIENT_SOLUTION,
      status: IdeaStatus.ACCEPTED,
      authorId: submitter.id,
    },
  });

  const existingAcceptedHistory = await prisma.evaluationHistory.findFirst({
    where: { ideaId: SEED_IDEA_ACCEPTED_ID },
  });
  if (!existingAcceptedHistory) {
    await prisma.evaluationHistory.create({
      data: {
        ideaId: SEED_IDEA_ACCEPTED_ID,
        evaluatorId: admin.id,
        previousStatus: null,
        newStatus: IdeaStatus.UNDER_REVIEW,
        feedback: null,
      },
    });
    await prisma.evaluationHistory.create({
      data: {
        ideaId: SEED_IDEA_ACCEPTED_ID,
        evaluatorId: admin.id,
        previousStatus: IdeaStatus.UNDER_REVIEW,
        newStatus: IdeaStatus.ACCEPTED,
        feedback: "Approved, great fit.",
      },
    });
  }

  // Idea 4: REJECTED (one EvaluationHistory entry)
  await prisma.idea.upsert({
    where: { id: SEED_IDEA_REJECTED_ID },
    update: {},
    create: {
      id: SEED_IDEA_REJECTED_ID,
      title: "Blockchain-Based Expense Tracking",
      description:
        "Implement a blockchain-based system for tracking employee expenses that provides immutable audit trails and automated compliance checks for all financial transactions.",
      category: Category.OTHER,
      status: IdeaStatus.REJECTED,
      authorId: submitter.id,
    },
  });

  const existingRejectedHistory = await prisma.evaluationHistory.findFirst({
    where: { ideaId: SEED_IDEA_REJECTED_ID },
  });
  if (!existingRejectedHistory) {
    await prisma.evaluationHistory.create({
      data: {
        ideaId: SEED_IDEA_REJECTED_ID,
        evaluatorId: admin.id,
        previousStatus: null,
        newStatus: IdeaStatus.REJECTED,
        feedback: "Out of scope for this quarter.",
      },
    });
  }

  console.log("Seed completed successfully.");
  console.log(`Admin: ${admin.email}`);
  console.log(`Submitter: ${submitter.email}`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
