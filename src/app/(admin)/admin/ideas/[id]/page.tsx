import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { format } from "date-fns";
import { StatusBadge } from "@/components/ideas/StatusBadge";
import { EvaluationHistoryList } from "@/components/ideas/EvaluationHistoryList";
import { EvaluationDialog } from "@/components/admin/EvaluationDialog";

interface AdminIdeaDetailPageProps {
  params: Promise<{ id: string }>;
}

const categoryLabels: Record<string, string> = {
  TECHNICAL: "Technical",
  PROCESS_IMPROVEMENT: "Process Improvement",
  CLIENT_SOLUTION: "Client Solution",
  OTHER: "Other",
};

export default async function AdminIdeaDetailPage({
  params,
}: AdminIdeaDetailPageProps) {
  const { id } = await params;

  const idea = await prisma.idea.findUnique({
    where: { id },
    include: {
      author: true,
      attachment: true,
      history: {
        include: {
          evaluator: { select: { fullName: true } },
        },
        orderBy: { createdAt: "asc" },
      },
    },
  });

  if (!idea) {
    notFound();
  }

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

      <div className="border rounded-md p-4 space-y-1">
        <p className="text-sm font-medium">Submitted by</p>
        <p className="text-sm">{idea.author.fullName}</p>
        <p className="text-sm text-muted-foreground">{idea.author.email}</p>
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
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Evaluation History</h2>
          <EvaluationDialog ideaId={idea.id} currentStatus={idea.status} />
        </div>
        <EvaluationHistoryList entries={idea.history} />
      </div>
    </div>
  );
}
