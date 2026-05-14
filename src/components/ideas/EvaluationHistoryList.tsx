import type { EvaluationHistory, IdeaStatus } from "@prisma/client";
import { format } from "date-fns";

interface EvaluationHistoryEntry extends EvaluationHistory {
  evaluator: { fullName: string };
}

interface EvaluationHistoryListProps {
  entries: EvaluationHistoryEntry[];
}

function formatStatus(status: IdeaStatus | null): string {
  if (!status) return "(none)";
  return status.replace("_", " ");
}

export function EvaluationHistoryList({ entries }: EvaluationHistoryListProps) {
  if (entries.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No evaluation history yet.</p>
    );
  }

  return (
    <ul className="space-y-3">
      {entries.map((entry) => (
        <li key={entry.id} className="text-sm border rounded-md p-3 space-y-1">
          <p>
            <span className="font-medium">
              {formatStatus(entry.previousStatus)} → {formatStatus(entry.newStatus)}
            </span>{" "}
            by {entry.evaluator.fullName} on{" "}
            {format(new Date(entry.createdAt), "MMM d, yyyy 'at' h:mm a")}
          </p>
          {entry.feedback && (
            <p className="text-muted-foreground">{entry.feedback}</p>
          )}
        </li>
      ))}
    </ul>
  );
}
