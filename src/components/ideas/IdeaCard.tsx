import type { Category, IdeaStatus } from "@prisma/client";
import Link from "next/link";
import { format } from "date-fns";
import { StatusBadge } from "@/components/ideas/StatusBadge";

interface IdeaCardProps {
  idea: {
    id: string;
    title: string;
    category: Category;
    status: IdeaStatus;
    createdAt: Date;
  };
}

const categoryLabels: Record<Category, string> = {
  TECHNICAL: "Technical",
  PROCESS_IMPROVEMENT: "Process Improvement",
  CLIENT_SOLUTION: "Client Solution",
  OTHER: "Other",
};

export function IdeaCard({ idea }: IdeaCardProps) {
  return (
    <Link
      href={`/ideas/${idea.id}`}
      className="block p-4 border rounded-lg hover:bg-accent transition-colors"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-medium truncate">{idea.title}</h3>
          <p className="text-sm text-muted-foreground mt-1">
            {categoryLabels[idea.category]}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <StatusBadge status={idea.status} />
          <span className="text-xs text-muted-foreground">
            {format(new Date(idea.createdAt), "MMM d, yyyy")}
          </span>
        </div>
      </div>
    </Link>
  );
}
