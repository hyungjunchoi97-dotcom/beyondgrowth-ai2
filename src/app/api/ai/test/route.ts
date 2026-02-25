import { NextResponse } from "next/server";

export async function GET() {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        { error: "API key not found" },
        { status: 500 }
      );
    }

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 100,
        messages: [
          {
            role: "user",
            content: "Say hello from Claude",
          },
        ],
      }),
    });

    const data = await res.json();

    return NextResponse.json({
      success: true,
      claudeResponse: data,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to call Claude API" },
      { status: 500 }
    );
  }
}