import { prisma } from "@/lib/prisma";
import { IdeaStatus } from "@prisma/client";
import { StatusBadge } from "@/components/ideas/StatusBadge";
import { IdeaFilters } from "@/components/admin/IdeaFilters";
import Link from "next/link";
import { format } from "date-fns";
import { Suspense } from "react";

interface AdminIdeasPageProps {
  searchParams: Promise<{ status?: string }>;
}

const categoryLabels: Record<string, string> = {
  TECHNICAL: "Technical",
  PROCESS_IMPROVEMENT: "Process Improvement",
  CLIENT_SOLUTION: "Client Solution",
  OTHER: "Other",
};

export default async function AdminIdeasPage({
  searchParams,
}: AdminIdeasPageProps) {
  const { status: rawStatus } = await searchParams;

  const validStatus =
    typeof rawStatus === "string" &&
    (Object.values(IdeaStatus) as string[]).includes(rawStatus)
      ? (rawStatus as IdeaStatus)
      : undefined;

  const ideas = await prisma.idea.findMany({
    where: validStatus ? { status: validStatus } : {},
    include: {
      author: { select: { fullName: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">All Ideas</h1>

      <Suspense>
        <IdeaFilters />
      </Suspense>

      {ideas.length === 0 ? (
        <p className="text-muted-foreground text-center py-12">
          No ideas found{validStatus ? ` with status "${validStatus}"` : ""}.
        </p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-muted">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Title</th>
                <th className="text-left px-4 py-3 font-medium">Author</th>
                <th className="text-left px-4 py-3 font-medium">Category</th>
                <th className="text-left px-4 py-3 font-medium">Status</th>
                <th className="text-left px-4 py-3 font-medium">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {ideas.map((idea) => (
                <tr key={idea.id} className="border-t hover:bg-accent/50">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/ideas/${idea.id}`}
                      className="font-medium hover:underline"
                    >
                      {idea.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {idea.author.fullName}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {categoryLabels[idea.category]}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={idea.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {format(new Date(idea.createdAt), "MMM d, yyyy")}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
