import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const createSchema = z.object({
  accountId: z.string(),
  content: z.string().min(1),
  parts: z.string().optional(),
  ctaComment: z.string().optional(),
  status: z.enum(["DRAFT", "SCHEDULED"]).default("DRAFT"),
  scheduledAt: z.string().datetime().optional(),
});

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const accountId = searchParams.get("accountId");
  const status = searchParams.get("status");

  const where: Record<string, unknown> = {};
  if (accountId) where.accountId = accountId;
  if (status) where.status = status;

  const posts = await prisma.post.findMany({
    where,
    include: { account: { select: { name: true, username: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(posts);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await prisma.post.create({
    data: {
      ...parsed.data,
      scheduledAt: parsed.data.scheduledAt
        ? new Date(parsed.data.scheduledAt)
        : null,
    },
  });

  return NextResponse.json(post, { status: 201 });
}
