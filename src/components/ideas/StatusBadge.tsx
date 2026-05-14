import type { IdeaStatus } from "@prisma/client";
import { cn } from "@/lib/utils";

const statusConfig: Record<IdeaStatus, { label: string; className: string }> = {
  SUBMITTED: {
    label: "Submitted",
    className: "bg-status-submitted text-white",
  },
  UNDER_REVIEW: {
    label: "Under Review",
    className: "bg-status-under-review text-white",
  },
  ACCEPTED: {
    label: "Accepted",
    className: "bg-status-accepted text-white",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-status-rejected text-white",
  },
};

interface StatusBadgeProps {
  status: IdeaStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
        config.className
      )}
    >
      {config.label}
    </span>
  );
}
