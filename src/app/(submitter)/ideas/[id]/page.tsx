import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { StatusBadge } from "@/components/ideas/StatusBadge";
import { EvaluationHistoryList } from "@/components/ideas/EvaluationHistoryList";

interface IdeaDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function IdeaDetailPage({ params }: IdeaDetailPageProps) {
  const { id } = await params;
  const session = await auth();

  const idea = await prisma.idea.findUnique({
    where: { id },
    include: {
      attachment: true,
      history: {
        include: {
          evaluator: { select: { fullName: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!idea || idea.authorId !== session!.user.id) {
    notFound();
  }

  const categoryLabels: Record<string, string> = {
    TECHNICAL: "Technical",
    PROCESS_IMPROVEMENT: "Process Improvement",
    CLIENT_SOLUTION: "Client Solution",
    OTHER: "Other",
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-2">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-bold">{idea.title}</h1>
          <StatusBadge status={idea.status} />
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span>{categoryLabels[idea.category]}</span>
          <span>Submitted {format(new Date(idea.createdAt), "MMM d, yyyy")}</span>
        </div>
      </div>

      <div className="prose prose-sm max-w-none">
        <p className="whitespace-pre-wrap">{idea.description}</p>
      </div>

      {idea.attachment && (
        <div className="border rounded-md p-4">
          <p className="text-sm font-medium mb-1">Attachment</p>
          <a
            href={`/api/files/${idea.attachment.id}`}
            className="text-sm text-blue-600 underline hover:text-blue-800"
          >
            {idea.attachment.originalName}
          </a>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Evaluation History</h2>
        <EvaluationHistoryList entries={idea.history} />
      </div>
    </div>
  );
}
