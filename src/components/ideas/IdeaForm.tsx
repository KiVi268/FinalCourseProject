"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createIdea } from "@/actions/ideas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const initialState = { success: false, errors: {} };

export function IdeaForm() {
  const router = useRouter();
  const [state, action, isPending] = useActionState(createIdea, initialState);

  useEffect(() => {
    if (state.success && state.data?.ideaId) {
      router.push(`/ideas/${state.data.ideaId}`);
    }
  }, [state, router]);

  return (
    <form action={action} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          required
          minLength={5}
          maxLength={120}
          placeholder="Brief, descriptive title (5–120 characters)"
        />
        {state.errors?.title && (
          <p className="text-sm text-red-500">{state.errors.title[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          required
          minLength={20}
          maxLength={5000}
          rows={6}
          placeholder="Describe your idea in detail (20–5000 characters)"
        />
        {state.errors?.description && (
          <p className="text-sm text-red-500">{state.errors.description[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <Select name="category" required>
          <SelectTrigger id="category">
            <SelectValue placeholder="Select a category" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="TECHNICAL">Technical</SelectItem>
            <SelectItem value="PROCESS_IMPROVEMENT">Process Improvement</SelectItem>
            <SelectItem value="CLIENT_SOLUTION">Client Solution</SelectItem>
            <SelectItem value="OTHER">Other</SelectItem>
          </SelectContent>
        </Select>
        {state.errors?.category && (
          <p className="text-sm text-red-500">{state.errors.category[0]}</p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="file">Attachment (optional)</Label>
        <Input
          id="file"
          name="file"
          type="file"
          accept=".pdf,.png,.jpg,.jpeg,.docx,.pptx"
        />
        <p className="text-xs text-muted-foreground">
          Allowed: PDF, PNG, JPEG, DOCX, PPTX. Max 10 MB.
        </p>
        {state.errors?.file && (
          <p className="text-sm text-red-500">{state.errors.file[0]}</p>
        )}
      </div>

      <Button type="submit" className="w-full" disabled={isPending}>
        {isPending ? "Submitting…" : "Submit Idea"}
      </Button>
    </form>
  );
}
