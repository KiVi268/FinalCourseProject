import { IdeaForm } from "@/components/ideas/IdeaForm";
import Link from "next/link";

export default function NewIdeaPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/ideas" className="text-sm text-muted-foreground hover:text-foreground">
          ← Back to My Ideas
        </Link>
      </div>
      <h1 className="text-2xl font-bold">Submit New Idea</h1>
      <IdeaForm />
    </div>
  );
}
