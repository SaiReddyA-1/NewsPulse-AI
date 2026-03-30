import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import { getArticlesCollection } from "@/lib/db/mongodb";
import { config } from "@/lib/config";

let groqClient: Groq | null = null;
function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: config.groqApiKey });
  return groqClient;
}

export async function POST(request: NextRequest) {
  try {
    const { date } = await request.json();
    if (!date) return NextResponse.json({ error: "date required" }, { status: 400 });

    const [y, m, d] = date.split("-").map(Number);
    const start = new Date(y, m - 1, d, 0, 0, 0);
    const end = new Date(y, m - 1, d, 23, 59, 59);

    const collection = await getArticlesCollection();
    const articles = await collection
      .find({ publishedAt: { $gte: start, $lte: end } })
      .sort({ credibilityScore: -1 })
      .limit(15)
      .toArray();

    if (articles.length === 0) {
      return NextResponse.json({ brief: null, count: 0, topCategories: [], avgCredibility: 0 });
    }

    // Stats
    const catCounts: Record<string, number> = {};
    articles.forEach((a) => { catCounts[a.category] = (catCounts[a.category] || 0) + 1; });
    const topCategories = Object.entries(catCounts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([c]) => c);
    const avgCredibility = Math.round(articles.reduce((s, a) => s + a.credibilityScore, 0) / articles.length);

    let brief = "";
    if (config.groqApiKey) {
      const context = articles.slice(0, 8)
        .map((a) => `- ${a.title} (${a.sourceName}, ${a.category}): ${a.summary || (a.cleanedContent || "").substring(0, 150)}`)
        .join("\n");
      const formattedDate = new Date(y, m - 1, d).toLocaleDateString("en-US", {
        weekday: "long", year: "numeric", month: "long", day: "numeric",
      });
      try {
        const groq = getGroq();
        const res = await groq.chat.completions.create({
          model: "llama-3.1-8b-instant",
          messages: [
            { role: "system", content: "Write a concise 3-4 sentence daily news brief. Plain paragraph only — no bullets, no markdown, no headers. Start with the date." },
            { role: "user", content: `Daily brief for ${formattedDate}:\n${context}` },
          ],
          temperature: 0.3,
          max_tokens: 250,
        });
        brief = res.choices[0]?.message?.content?.trim() || "";
      } catch { brief = ""; }
    }

    return NextResponse.json({ brief, count: articles.length, topCategories, avgCredibility });
  } catch (error) {
    console.error("[DailyBrief]", error);
    return NextResponse.json({ error: "Failed" }, { status: 500 });
  }
}
