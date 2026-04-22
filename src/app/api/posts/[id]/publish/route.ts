import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { publishToThreads, replyToThread } from "@/lib/threads-api";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const post = await prisma.post.findUnique({
    where: { id },
    include: { account: true },
  });

  if (!post) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  if (!post.account.threadsUserId) {
    return NextResponse.json(
      { error: "Account missing Threads User ID" },
      { status: 400 }
    );
  }

  try {
    // Publish main thread
    const result = await publishToThreads(
      post.account.accessToken,
      post.account.threadsUserId,
      post.content
    );

    // Publish CTA comment if exists
    if (post.ctaComment && result.id) {
      await replyToThread(
        post.account.accessToken,
        post.account.threadsUserId,
        result.id,
        post.ctaComment
      );
    }

    // Update post status
    const updated = await prisma.post.update({
      where: { id },
      data: {
        status: "PUBLISHED",
        publishedAt: new Date(),
        threadMediaId: result.id,
        permalink: result.permalink,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    await prisma.post.update({
      where: { id },
      data: { status: "FAILED" },
    });

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Publish failed" },
      { status: 500 }
    );
  }
}
