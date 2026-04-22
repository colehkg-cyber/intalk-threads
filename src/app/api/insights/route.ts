import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const days = parseInt(searchParams.get("days") || "7");
  const since = new Date();
  since.setDate(since.getDate() - days);

  // Account insights (latest per account)
  const accounts = await prisma.account.findMany({
    where: { isActive: true },
    select: {
      id: true,
      name: true,
      username: true,
      accountInsights: {
        orderBy: { measuredAt: "desc" },
        take: 1,
      },
    },
  });

  // Aggregate post insights
  const postInsights = await prisma.postInsight.findMany({
    where: { measuredAt: { gte: since } },
    include: {
      post: {
        select: { accountId: true, content: true, permalink: true },
      },
    },
    orderBy: { measuredAt: "desc" },
  });

  // KPI totals
  const kpi = {
    totalViews: 0,
    totalLikes: 0,
    totalReplies: 0,
    totalFollowers: 0,
  };

  for (const account of accounts) {
    const latest = account.accountInsights[0];
    if (latest) {
      kpi.totalViews += latest.views;
      kpi.totalLikes += latest.likes;
      kpi.totalReplies += latest.replies;
      kpi.totalFollowers += latest.followers;
    }
  }

  // Top posts by views
  const postMap = new Map<string, { views: number; likes: number; content: string; permalink: string | null; account: string }>();
  for (const insight of postInsights) {
    const existing = postMap.get(insight.postId);
    if (!existing || insight.views > existing.views) {
      const acct = accounts.find((a) => a.id === insight.post.accountId);
      postMap.set(insight.postId, {
        views: insight.views,
        likes: insight.likes,
        content: insight.post.content,
        permalink: insight.post.permalink,
        account: acct?.name || "",
      });
    }
  }

  const topPosts = Array.from(postMap.values())
    .sort((a, b) => b.views - a.views)
    .slice(0, 10);

  // Trend data (daily aggregated insights)
  const accountInsightsTrend = await prisma.accountInsight.findMany({
    where: { measuredAt: { gte: since } },
    orderBy: { measuredAt: "asc" },
    select: {
      measuredAt: true,
      views: true,
      likes: true,
      replies: true,
      followers: true,
      account: { select: { name: true } },
    },
  });

  return NextResponse.json({
    kpi,
    accounts: accounts.map((a) => {
      const insight = a.accountInsights[0];
      return {
        id: a.id,
        name: a.name,
        username: a.username,
        views: insight?.views ?? 0,
        likes: insight?.likes ?? 0,
        replies: insight?.replies ?? 0,
        followers: insight?.followers ?? 0,
      };
    }),
    topPosts,
    trend: accountInsightsTrend,
  });
}
