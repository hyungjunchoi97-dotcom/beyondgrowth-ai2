import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { periodType, profileSummary, habitSummary } = body ?? {};

    return NextResponse.json({
      reportText: `[${periodType ?? "weekly"} 리포트]

프로필 요약:
${profileSummary ?? ""}

습관 요약:
${habitSummary ?? ""}

AI 분석은 곧 연결됩니다.`,
    });
  } catch (e: any) {
    return NextResponse.json(
      { error: "Failed", detail: String(e?.message ?? e) },
      { status: 500 }
    );
  }
}