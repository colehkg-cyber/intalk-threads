import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import { z } from "zod";

const createSchema = z.object({
  name: z.string().min(1),
  username: z.string().min(1),
  accessToken: z.string().min(1),
  threadsUserId: z.string().optional(),
  persona: z.string().optional(),
  systemInstruction: z.string().optional(),
  modelPreference: z.string().default("claude-sonnet-4-6"),
});

export async function GET() {
  const accounts = await prisma.account.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      username: true,
      threadsUserId: true,
      persona: true,
      systemInstruction: true,
      modelPreference: true,
      isActive: true,
      createdAt: true,
    },
  });
  return NextResponse.json(accounts);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { accessToken, ...rest } = parsed.data;
  const account = await prisma.account.create({
    data: {
      ...rest,
      accessToken: encrypt(accessToken),
    },
  });

  return NextResponse.json(account, { status: 201 });
}
