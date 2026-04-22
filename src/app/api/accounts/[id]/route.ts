import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { encrypt } from "@/lib/crypto";
import { z } from "zod";

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  username: z.string().min(1).optional(),
  accessToken: z.string().min(1).optional(),
  threadsUserId: z.string().optional(),
  persona: z.string().optional(),
  systemInstruction: z.string().optional(),
  modelPreference: z.string().optional(),
  isActive: z.boolean().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const account = await prisma.account.findUnique({
    where: { id },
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

  if (!account) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(account);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const body = await request.json();
  const parsed = updateSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { accessToken, ...rest } = parsed.data;
  const data: Record<string, unknown> = { ...rest };

  if (accessToken) {
    data.accessToken = encrypt(accessToken);
  }

  const account = await prisma.account.update({
    where: { id },
    data,
  });

  return NextResponse.json(account);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.account.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
