import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

let groqClient: Groq | null = null;
function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return groqClient;
}

export async function POST(request: NextRequest) {
  try {
    const { title, content, sourceName } = await request.json();

    if (!title || !content) {
      return NextResponse.json({ error: "title and content required" }, { status: 400 });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "Groq API not configured" }, { status: 500 });
    }

    const groq = getGroq();
    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        {
          role: "system",
          content: `Summarize this news article in 4-5 sentences. Your response must contain ONLY the summary paragraph - no introductions, no labels, no "Here's a summary", no prefixes. Start your first word with the subject of the news. Be factual, objective, plain English. No markdown, no bullet points.`,
        },
        {
          role: "user",
          content: `Title: ${title}\nSource: ${sourceName || "Unknown"}\n\nArticle:\n${content.substring(0, 3000)}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 400,
    });

    const summary = response.choices[0]?.message?.content?.trim() || "Unable to generate summary.";

    return NextResponse.json({ summary });
  } catch (error) {
    console.error("[Summarize] Error:", error);
    return NextResponse.json({ error: "Summarization failed" }, { status: 500 });
  }
}
