import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { fetchThreadInsights, fetchUserInsights } from "@/lib/threads-api";

export async function POST() {
  const accounts = await prisma.account.findMany({
    where: { isActive: true },
    include: {
      posts: {
        where: { status: "PUBLISHED", threadMediaId: { not: null } },
        select: { id: true, threadMediaId: true },
      },
    },
  });

  let synced = 0;

  for (const account of accounts) {
    // Sync account-level insights
    if (account.threadsUserId) {
      const userMetrics = await fetchUserInsights(
        account.accessToken,
        account.threadsUserId
      );

      if (userMetrics) {
        await prisma.accountInsight.create({
          data: {
            accountId: account.id,
            views: userMetrics.views || 0,
            likes: userMetrics.likes || 0,
            replies: userMetrics.replies || 0,
            followers: userMetrics.followers_count || 0,
            clicks: 0,
          },
        });
        synced++;
      }
    }

    // Sync post-level insights
    for (const post of account.posts) {
      if (!post.threadMediaId) continue;

      const metrics = await fetchThreadInsights(
        account.accessToken,
        post.threadMediaId
      );

      if (metrics) {
        await prisma.postInsight.create({
          data: {
            postId: post.id,
            views: metrics.views || 0,
            likes: metrics.likes || 0,
            replies: metrics.replies || 0,
            reposts: metrics.reposts || 0,
            quotes: metrics.quotes || 0,
            shares: metrics.shares || 0,
          },
        });
        synced++;
      }
    }
  }

  return NextResponse.json({ synced });
}
