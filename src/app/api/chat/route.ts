import { NextRequest, NextResponse } from "next/server";
import { processQuery } from "@/lib/services/rag";
import type { ChatMessage } from "@/lib/types";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, history = [] } = body as {
      message: string;
      history: ChatMessage[];
    };

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    const result = await processQuery(message, history);

    return NextResponse.json({
      answer: result.answer,
      sources: result.sources,
      articles: result.articles || null,
      dateMeta: result.dateMeta || null,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[API] Chat error:", error);
    return NextResponse.json(
      { error: "Chat processing failed" },
      { status: 500 }
    );
  }
}
