import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFilePath } from "@/lib/files";
import { NextResponse } from "next/server";
import { readFile, access } from "fs/promises";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_req: Request, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const attachment = await prisma.attachment.findUnique({
    where: { id },
    include: {
      idea: { select: { authorId: true } },
    },
  });

  if (!attachment) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  const isAuthor = session.user.id === attachment.idea.authorId;

  if (!isAdmin && !isAuthor) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const filePath = getFilePath(attachment.storedName);

  try {
    await access(filePath);
  } catch {
    return NextResponse.json({ error: "File not found on disk" }, { status: 404 });
  }

  const buffer = await readFile(filePath);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": attachment.mimeType,
      "Content-Disposition": `attachment; filename="${encodeURIComponent(attachment.originalName)}"`,
      "Content-Length": String(attachment.size),
    },
  });
}
