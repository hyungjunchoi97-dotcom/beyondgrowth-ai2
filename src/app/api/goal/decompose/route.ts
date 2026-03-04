import { NextResponse } from "next/server";

export const runtime = "nodejs";

const FALLBACK_ACTIONS = [
  { title: "목표 관련 딥워크 90분",   estimated_minutes: 90, difficulty: "hard"   },
  { title: "핵심 습관 루틴 실행",     estimated_minutes: 30, difficulty: "medium" },
  { title: "주간 계획 리뷰 20분",     estimated_minutes: 20, difficulty: "easy"   },
  { title: "독서 & 학습 30분",        estimated_minutes: 30, difficulty: "easy"   },
  { title: "운동 & 신체 관리 45분",   estimated_minutes: 45, difficulty: "medium" },
  { title: "인간관계 연락하기",       estimated_minutes: 15, difficulty: "easy"   },
  { title: "저널 & 회고 쓰기",        estimated_minutes: 20, difficulty: "easy"   },
  { title: "환경 정리 & 집중력 준비", estimated_minutes: 15, difficulty: "easy"   },
];

const VALID_DIFF = new Set(["easy", "medium", "hard"]);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { annual_goal_title, user_context, week_start_date, week_end_date } = body ?? {};

    if (!annual_goal_title) {
      return NextResponse.json({ weekly_actions: FALLBACK_ACTIONS });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ weekly_actions: FALLBACK_ACTIONS });
    }

    const userPrompt =
      `연간 목표: "${annual_goal_title}"\n` +
      `주간: ${week_start_date ?? "이번 주"} ~ ${week_end_date ?? ""}\n` +
      (user_context ? `맥락: ${user_context}\n` : "") +
      `\n이 목표에 맞는 이번 주 실행 과제 8개를 JSON으로만 반환하세요:\n` +
      `{"weekly_actions":[{"title":"...","estimated_minutes":숫자,"difficulty":"easy"|"medium"|"hard"}]}`;

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5-20251001",
        max_tokens: 512,
        system:
          "당신은 생산성 코치입니다. 반드시 유효한 JSON만 반환하세요. 마크다운, 설명, 추가 텍스트 없이 JSON만 출력하세요.",
        messages: [{ role: "user", content: userPrompt }],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({ weekly_actions: FALLBACK_ACTIONS });
    }

    const data = await res.json();
    const raw: string = data?.content?.[0]?.text ?? "";

    // Strip accidental markdown fences
    const clean = raw.replace(/```json?/g, "").replace(/```/g, "").trim();
    const parsed = JSON.parse(clean);
    const actions = parsed?.weekly_actions;

    if (!Array.isArray(actions) || actions.length === 0) {
      return NextResponse.json({ weekly_actions: FALLBACK_ACTIONS });
    }

    const sanitized = actions.slice(0, 8).map((a: any) => ({
      title: String(a.title ?? "액션").slice(0, 60),
      estimated_minutes: Math.max(5, Math.min(120, Number(a.estimated_minutes) || 30)),
      difficulty: VALID_DIFF.has(a.difficulty) ? a.difficulty : "medium",
    }));

    return NextResponse.json({ weekly_actions: sanitized });
  } catch {
    return NextResponse.json({ weekly_actions: FALLBACK_ACTIONS });
  }
}
