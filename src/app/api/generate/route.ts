import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateDrafts } from "@/lib/anthropic";
import { z } from "zod";

const schema = z.object({
  accountId: z.string(),
  topic: z.string().min(1),
  style: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const account = await prisma.account.findUnique({
    where: { id: parsed.data.accountId },
  });

  if (!account) {
    return NextResponse.json({ error: "Account not found" }, { status: 404 });
  }

  const drafts = await generateDrafts({
    model: account.modelPreference,
    systemInstruction: account.systemInstruction || "",
    persona: account.persona || "",
    topic: parsed.data.topic,
    style: parsed.data.style,
  });

  return NextResponse.json(drafts);
}
