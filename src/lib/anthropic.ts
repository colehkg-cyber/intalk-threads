import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

interface GenerateOptions {
  model: string;
  systemInstruction: string;
  persona: string;
  topic: string;
  style?: string;
}

export interface Draft {
  content: string;
  parts: string[];
  ctaComment: string;
}

export async function generateDrafts(options: GenerateOptions): Promise<Draft[]> {
  const { model, systemInstruction, persona, topic, style } = options;

  const systemPrompt = `${systemInstruction || "당신은 Threads SNS 전문 콘텐츠 크리에이터입니다."}

페르소나: ${persona || "일반"}

규칙:
- 각 후보는 독립적이고 서로 다른 톤/앵글이어야 합니다
- 500자를 넘지 않는 짧은 글을 작성합니다
- 해시태그는 최대 3개
- CTA 댓글도 함께 생성합니다 (첫 댓글에 달 질문/행동유도)
- 반드시 아래 JSON 형식으로만 응답합니다`;

  const userPrompt = `주제: ${topic}
${style ? `스타일: ${style}` : ""}

3개의 Threads 글 후보를 생성해주세요. 반드시 아래 JSON 형식으로만 응답하세요:

[
  {
    "content": "전체 글 내용",
    "parts": ["파트1", "파트2"],
    "ctaComment": "첫 댓글에 달 CTA"
  }
]`;

  const message = await anthropic.messages.create({
    model,
    max_tokens: 2048,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const text = message.content[0].type === "text" ? message.content[0].text : "";

  const jsonMatch = text.match(/\[[\s\S]*\]/);
  if (!jsonMatch) {
    throw new Error("AI 응답에서 JSON을 파싱할 수 없습니다.");
  }

  return JSON.parse(jsonMatch[0]) as Draft[];
}
