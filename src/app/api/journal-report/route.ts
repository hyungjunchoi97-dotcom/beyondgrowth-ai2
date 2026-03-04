import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

export const runtime = "nodejs";

const VERSION = "jr-2026-03-04-1520";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: cors });
}

export async function GET() {
  return NextResponse.json({ ok: true, method: "GET", version: VERSION }, { headers: cors });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { month, entries, lang } = body ?? {};

    if (!entries || !Array.isArray(entries) || entries.length < 3) {
      return NextResponse.json(
        { reportText: "이번 달 기록이 부족해 리포트를 생성할 수 없어요. 최소 3개 이상 작성해 주세요.", version: VERSION },
        { headers: cors },
      );
    }

    const entriesTxt = entries
      .map((e: any) => `[${e.date}] ${JSON.stringify(e.answers)}`)
      .join("\n");

    const client = new Anthropic();
    const msg = await client.messages.create({
      model: "claude-3-5-sonnet-20241022",
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: `아래는 ${month ?? "이번 달"} 저널 기록입니다. 각 항목은 날짜와 3개 질문에 대한 답변입니다.

${entriesTxt}

위 기록을 바탕으로 월간 리포트를 한국어로 작성하세요. 형식:

1) 이번 달 요약 (3~5줄)
2) 에너지를 준 것 (bullet)
3) 에너지를 뺏은 것 (bullet)
4) 배운 점 (bullet)
5) 다음 달 실험 3가지 (bullet)

마크다운 표 없이 plain text로, 서두 없이 바로 시작하세요.`,
        },
      ],
    });

    const rawText = msg.content
      .filter((b: any) => b.type === "text")
      .map((b: any) => b.text)
      .join("\n");
    console.log("[journal-report] rawText length=", rawText.length, "preview=", rawText.slice(0, 120));

    const reportText = rawText || "리포트 텍스트 추출 실패";

    return NextResponse.json({ reportText, version: VERSION }, { headers: cors });
  } catch (e: any) {
    return NextResponse.json(
      { reportText: `리포트 생성 중 오류가 발생했습니다: ${e?.message ?? ""}`, version: VERSION },
      { status: 500, headers: cors },
    );
  }
}
