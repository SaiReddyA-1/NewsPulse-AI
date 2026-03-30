import Groq from "groq-sdk";
import { config } from "../config";
import { getArticlesCollection } from "../db/mongodb";
import type { ChatMessage, ArticleSource, Article } from "../types";

let groqClient: Groq | null = null;

function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: config.groqApiKey });
  return groqClient;
}

const SYSTEM_PROMPT = `You are NewsPulse AI, an intelligent news assistant. Answer questions about current news using ONLY the retrieved articles below.

Rules:
1. ONLY use information from the provided articles. Do NOT make up facts.
2. Cite sources by mentioning article title and source name.
3. If articles don't have enough info, say so clearly.
4. Be conversational but factual. Keep responses concise (2-3 paragraphs).
5. When the user asks about trending topics, headlines, or news for a specific date, summarize the top articles from that date.
6. When returning multiple articles/topics, present each with its title, category, source, and a brief summary.`;

// Parse date references from user query
function parseDateFromQuery(query: string): { startDate: Date; endDate: Date } | null {
  const q = query.toLowerCase();

  // Patterns: "jan 20 2026", "january 20, 2026", "2026-01-20", "20 jan 2026", "20/01/2026", "01/20/2026"
  const patterns = [
    // "January 20, 2026" or "Jan 20 2026"
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s*(\d{4})\b/i,
    // "20 January 2026" or "20 Jan 2026"
    /\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?),?\s*(\d{4})\b/i,
    // "2026-01-20"
    /\b(\d{4})-(\d{2})-(\d{2})\b/,
    // "01/20/2026" or "20/01/2026"
    /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/,
  ];

  const monthMap: Record<string, number> = {
    jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
    apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
    aug: 7, august: 7, sep: 8, september: 8, oct: 9, october: 9,
    nov: 10, november: 10, dec: 11, december: 11,
  };

  // Pattern 1: Month Day Year
  let match = q.match(patterns[0]);
  if (match) {
    const month = monthMap[match[1].toLowerCase()];
    const day = parseInt(match[2]);
    const year = parseInt(match[3]);
    if (month !== undefined) {
      const startDate = new Date(year, month, day, 0, 0, 0);
      const endDate = new Date(year, month, day, 23, 59, 59);
      return { startDate, endDate };
    }
  }

  // Pattern 2: Day Month Year
  match = q.match(patterns[1]);
  if (match) {
    const day = parseInt(match[1]);
    const month = monthMap[match[2].toLowerCase()];
    const year = parseInt(match[3]);
    if (month !== undefined) {
      const startDate = new Date(year, month, day, 0, 0, 0);
      const endDate = new Date(year, month, day, 23, 59, 59);
      return { startDate, endDate };
    }
  }

  // Pattern 3: YYYY-MM-DD
  match = q.match(patterns[2]);
  if (match) {
    const year = parseInt(match[1]);
    const month = parseInt(match[2]) - 1;
    const day = parseInt(match[3]);
    const startDate = new Date(year, month, day, 0, 0, 0);
    const endDate = new Date(year, month, day, 23, 59, 59);
    return { startDate, endDate };
  }

  // Pattern 4: MM/DD/YYYY
  match = q.match(patterns[3]);
  if (match) {
    const first = parseInt(match[1]);
    const second = parseInt(match[2]);
    const year = parseInt(match[3]);
    // Assume MM/DD/YYYY format
    const month = first - 1;
    const day = second;
    const startDate = new Date(year, month, day, 0, 0, 0);
    const endDate = new Date(year, month, day, 23, 59, 59);
    return { startDate, endDate };
  }

  // Relative dates: "today", "yesterday", "last week"
  if (q.includes("today")) {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    return { startDate, endDate };
  }

  if (q.includes("yesterday")) {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0);
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 23, 59, 59);
    return { startDate, endDate };
  }

  if (q.includes("last week") || q.includes("past week")) {
    const now = new Date();
    const startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7, 0, 0, 0);
    const endDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
    return { startDate, endDate };
  }

  // Month + Year: "January 2026", "Jan 2026"
  const monthYearMatch = q.match(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+(\d{4})\b/i);
  if (monthYearMatch) {
    const month = monthMap[monthYearMatch[1].toLowerCase()];
    const year = parseInt(monthYearMatch[2]);
    if (month !== undefined) {
      const startDate = new Date(year, month, 1, 0, 0, 0);
      const endDate = new Date(year, month + 1, 0, 23, 59, 59);
      return { startDate, endDate };
    }
  }

  return null;
}

// Detect if query is asking for trending/headlines/topics
function isTrendingQuery(query: string): boolean {
  const q = query.toLowerCase();
  const trendingKeywords = [
    "trending", "headlines", "top news", "top stories", "what's happening",
    "whats happening", "popular", "hot topics", "breaking news", "latest news",
    "news update", "what happened", "major events", "top topics", "trending topics",
    "headlines of the day", "news of the day", "news for", "news on", "news from",
  ];
  return trendingKeywords.some((kw) => q.includes(kw));
}

export interface ChatArticle {
  articleId: string;
  title: string;
  sourceName: string;
  url: string;
  imageUrl: string | null;
  category: string;
  summary: string | null;
  publishedAt: string;
  credibilityScore: number;
  wordCount: number;
}

// Generate summaries for articles that don't have one and persist them to DB
async function ensureSummaries(articles: Article[], groq: Groq): Promise<Article[]> {
  const missing = articles.filter((a) => !a.summary || a.summary.trim() === "");
  if (missing.length === 0) return articles;

  const collection = await getArticlesCollection();
  const updated = [...articles];

  // Process up to 4 at a time to stay within rate limits
  for (const article of missing.slice(0, 4)) {
    try {
      const response = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content:
              "Summarize this news article in 3-4 sentences. Be factual, concise, plain English. No markdown, no bullet points.",
          },
          {
            role: "user",
            content: `Title: ${article.title}\nSource: ${article.sourceName}\n\n${article.cleanedContent.substring(0, 2000)}`,
          },
        ],
        temperature: 0.3,
        max_tokens: 250,
      });

      const summary = response.choices[0]?.message?.content?.trim() || null;
      if (summary) {
        await collection.updateOne({ articleId: article.articleId }, { $set: { summary } });
        const idx = updated.findIndex((a) => a.articleId === article.articleId);
        if (idx !== -1) updated[idx] = { ...updated[idx], summary };
      }
    } catch (err) {
      console.error(`[RAG] Summary generation failed for ${article.articleId}:`, err);
    }
  }

  return updated;
}

export async function processQuery(
  query: string,
  conversationHistory: ChatMessage[] = []
): Promise<{ answer: string; sources: ArticleSource[]; articles?: ChatArticle[]; dateMeta?: { date: string; label: string; count: number } }> {
  const collection = await getArticlesCollection();
  let articles: Article[] = [];

  // Parse date filter from query
  const dateFilter = parseDateFromQuery(query);
  const isTrending = isTrendingQuery(query);

  if (dateFilter) {
    // Date-filtered query
    const dateQuery: Record<string, unknown> = {
      publishedAt: {
        $gte: dateFilter.startDate,
        $lte: dateFilter.endDate,
      },
    };

    // If also a text search, combine
    const searchWords = query
      .replace(/\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi, "")
      .replace(/\b\d{1,4}[\/\-]\d{1,2}[\/\-]\d{1,4}\b/g, "")
      .replace(/\b\d{4}\b/g, "")
      .replace(/\b(trending|headlines|top|news|stories|topics|what|are|the|in|on|of|for|from|can|you|tell|me|show|get|give|happened|happening)\b/gi, "")
      .trim();

    if (searchWords.length > 2) {
      try {
        dateQuery.$text = { $search: searchWords };
        articles = (await collection
          .find(dateQuery)
          .sort({ publishedAt: -1 })
          .limit(10)
          .toArray()) as unknown as Article[];
      } catch {
        const regex = new RegExp(searchWords.split(/\s+/).join("|"), "i");
        articles = (await collection
          .find({
            ...dateQuery,
            $or: [{ title: regex }, { summary: regex }],
          })
          .sort({ publishedAt: -1 })
          .limit(10)
          .toArray()) as unknown as Article[];
      }
    }

    // If no text results or no search words, get all articles for that date
    if (articles.length === 0) {
      articles = (await collection
        .find({ publishedAt: { $gte: dateFilter.startDate, $lte: dateFilter.endDate } })
        .sort({ credibilityScore: -1, publishedAt: -1 })
        .limit(10)
        .toArray()) as unknown as Article[];
    }
  } else if (isTrending) {
    // Trending query without specific date - get recent trending
    articles = (await collection
      .find({ credibilityScore: { $gte: 50 } })
      .sort({ publishedAt: -1 })
      .limit(10)
      .toArray()) as unknown as Article[];
  } else {
    // Regular text search
    try {
      articles = (await collection
        .find(
          { $text: { $search: query } },
          { projection: { score: { $meta: "textScore" } } }
        )
        .sort({ score: { $meta: "textScore" } })
        .limit(6)
        .toArray()) as unknown as Article[];
    } catch {
      const regex = new RegExp(query.split(" ").join("|"), "i");
      articles = (await collection
        .find({ $or: [{ title: regex }, { summary: regex }] })
        .sort({ publishedAt: -1 })
        .limit(6)
        .toArray()) as unknown as Article[];
    }
  }

  if (articles.length === 0 && !dateFilter) {
    articles = (await collection
      .find({})
      .sort({ publishedAt: -1 })
      .limit(5)
      .toArray()) as unknown as Article[];
  }

  if (articles.length === 0) {
    const dateStr = dateFilter
      ? `${dateFilter.startDate.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`
      : "";
    return {
      answer: dateFilter
        ? `I don't have any articles from ${dateStr} in my database. Try a different date or click 'Fetch News' to ingest more articles.`
        : "I don't have any articles in my database yet. Click 'Fetch News' to ingest some news first!",
      sources: [],
    };
  }

  // Ensure all articles have summaries — generate + persist any that are missing
  if (config.groqApiKey) {
    articles = await ensureSummaries(articles, getGroq());
  }

  // Build article cards data for frontend
  const chatArticles: ChatArticle[] = articles.map((a) => ({
    articleId: a.articleId,
    title: a.title,
    sourceName: a.sourceName,
    url: a.url,
    imageUrl: a.imageUrl,
    category: a.category,
    summary: a.summary,
    publishedAt: new Date(a.publishedAt).toISOString(),
    credibilityScore: a.credibilityScore,
    wordCount: a.wordCount,
  }));

  const context = articles
    .map((a, i) =>
      `[${i + 1}] "${a.title}" (${a.sourceName}, ${a.category}, Credibility: ${a.credibilityScore}/100, Published: ${new Date(a.publishedAt).toLocaleDateString()})\n${a.summary || a.cleanedContent.substring(0, 400)}`
    )
    .join("\n\n");

  if (!config.groqApiKey) {
    return {
      answer: articles
        .slice(0, 3)
        .map((a) => `**${a.title}** (${a.sourceName}): ${a.summary || a.cleanedContent.substring(0, 150)}`)
        .join("\n\n"),
      sources: extractSources(articles),
      articles: chatArticles,
    };
  }

  try {
    const groq = getGroq();
    const messages: { role: "system" | "user" | "assistant"; content: string }[] = [
      { role: "system", content: SYSTEM_PROMPT },
    ];

    for (const msg of conversationHistory.slice(-6)) {
      messages.push({ role: msg.role, content: msg.content });
    }

    messages.push({
      role: "user",
      content: `Articles:\n${context}\n\nQuestion: ${query}`,
    });

    // Use 8b model for chat to save tokens
    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages,
      temperature: 0.4,
      max_tokens: 600,
    });

    return {
      answer: response.choices[0]?.message?.content?.trim() || "Error generating response.",
      sources: extractSources(articles),
      articles: (isTrending || dateFilter) ? chatArticles : undefined,
      dateMeta: dateFilter ? {
        date: dateFilter.startDate.toISOString().split("T")[0],
        label: dateFilter.startDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" }),
        count: articles.length,
      } : undefined,
    };
  } catch (error) {
    console.error("[Chatbot] Groq error:", (error as Error).message);
    return {
      answer: `Here's what I found:\n\n${articles
        .slice(0, 3)
        .map((a) => `**${a.title}** (${a.sourceName})\n${a.summary || a.cleanedContent.substring(0, 200)}`)
        .join("\n\n")}`,
      sources: extractSources(articles),
      articles: chatArticles,
    };
  }
}

function extractSources(articles: Article[]): ArticleSource[] {
  return articles.slice(0, 5).map((a) => ({
    title: a.title,
    sourceName: a.sourceName,
    url: a.url,
    publishedAt: new Date(a.publishedAt).toISOString(),
    category: a.category,
  }));
}
