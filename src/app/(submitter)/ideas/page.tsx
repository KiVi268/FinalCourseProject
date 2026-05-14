import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { IdeaCard } from "@/components/ideas/IdeaCard";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function IdeasPage() {
  const session = await auth();

  const ideas = await prisma.idea.findMany({
    where: { authorId: session!.user.id },
    select: {
      id: true,
      title: true,
      category: true,
      status: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Ideas</h1>
        <Link href="/ideas/new" className={cn(buttonVariants())}>
          Submit New Idea
        </Link>
      </div>

      {ideas.length === 0 ? (
        <div className="text-center py-16 space-y-4">
          <p className="text-muted-foreground">
            You haven&apos;t submitted any ideas yet.
          </p>
          <Link href="/ideas/new" className={cn(buttonVariants())}>
            Submit your first idea
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {ideas.map((idea) => (
            <IdeaCard key={idea.id} idea={idea} />
          ))}
        </div>
      )}
    </div>
  );
}
