"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { transitionStatus } from "@/actions/evaluations";
import type { IdeaStatus } from "@prisma/client";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

const ALLOWED_TRANSITIONS: Record<IdeaStatus, IdeaStatus[]> = {
  SUBMITTED: ["UNDER_REVIEW", "ACCEPTED", "REJECTED"],
  UNDER_REVIEW: ["ACCEPTED", "REJECTED"],
  ACCEPTED: [],
  REJECTED: [],
};

const STATUS_LABELS: Record<IdeaStatus, string> = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
};

interface EvaluationDialogProps {
  ideaId: string;
  currentStatus: IdeaStatus;
}

const initialState: { success: boolean; errors?: Record<string, string[]> } = { success: false };

export function EvaluationDialog({ ideaId, currentStatus }: EvaluationDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [state, action, isPending] = useActionState(transitionStatus, initialState);

  const allowedTransitions = ALLOWED_TRANSITIONS[currentStatus];

  useEffect(() => {
    if (state.success) {
      setOpen(false);
      router.refresh();
    }
  }, [state.success, router]);

  if (allowedTransitions.length === 0) {
    return null;
  }

  const requiresFeedback =
    selectedStatus === "ACCEPTED" || selectedStatus === "REJECTED";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" />}>
        Evaluate
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Evaluate Idea</DialogTitle>
        </DialogHeader>
        <form action={action} className="space-y-4">
          <input type="hidden" name="ideaId" value={ideaId} />

          <div className="space-y-2">
            <Label htmlFor="newStatus">New Status</Label>
            <Select
              name="newStatus"
              required
              onValueChange={(val) => setSelectedStatus((val as string) ?? "")}
            >
              <SelectTrigger id="newStatus">
                <SelectValue placeholder="Select new status" />
              </SelectTrigger>
              <SelectContent>
                {allowedTransitions.map((status) => (
                  <SelectItem key={status} value={status}>
                    {STATUS_LABELS[status]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {state.errors?.newStatus && (
              <p className="text-sm text-red-500">{state.errors.newStatus[0]}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="feedback">
              Feedback{requiresFeedback ? " (required)" : " (optional)"}
            </Label>
            <Textarea
              id="feedback"
              name="feedback"
              rows={4}
              required={requiresFeedback}
              placeholder={
                requiresFeedback
                  ? "Feedback is required for this transition"
                  : "Optional feedback for the submitter"
              }
            />
            {state.errors?.feedback && (
              <p className="text-sm text-red-500">{state.errors.feedback[0]}</p>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? "Saving…" : "Save Decision"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
