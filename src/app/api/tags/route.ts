import { NextResponse } from "next/server";
import { getArticlesCollection } from "@/lib/db/mongodb";

// Common words to exclude from tags
const STOP_WORDS = new Set([
  "the", "a", "an", "is", "are", "was", "were", "be", "been", "being",
  "have", "has", "had", "do", "does", "did", "will", "would", "could",
  "should", "may", "might", "shall", "can", "need", "dare", "ought",
  "to", "of", "in", "for", "on", "with", "at", "by", "from", "as",
  "into", "through", "during", "before", "after", "above", "below",
  "between", "out", "off", "over", "under", "again", "further", "then",
  "once", "here", "there", "when", "where", "why", "how", "all", "both",
  "each", "few", "more", "most", "other", "some", "such", "no", "nor",
  "not", "only", "own", "same", "so", "than", "too", "very", "just",
  "because", "but", "and", "or", "if", "while", "about", "up", "new",
  "says", "said", "also", "its", "it", "this", "that", "what", "which",
  "who", "whom", "these", "those", "am", "he", "she", "his", "her",
  "they", "them", "their", "my", "your", "our", "we", "you", "i", "me",
  "him", "us", "after", "get", "one", "two", "first", "last", "day",
  "year", "time", "way", "back", "now", "even", "still", "well", "like",
  "make", "know", "take", "come", "go", "see", "look", "find", "give",
  "tell", "think", "say", "help", "show", "try", "ask", "use", "work",
  "call", "keep", "let", "begin", "seem", "set", "put", "run", "pay",
  "move", "live", "play", "read", "post", "been", "much", "many",
]);

export async function GET() {
  try {
    const collection = await getArticlesCollection();

    // Get recent articles from last 48 hours
    const cutoff = new Date(Date.now() - 48 * 60 * 60 * 1000);
    const articles = await collection
      .find(
        { publishedAt: { $gte: cutoff } },
        { projection: { title: 1, category: 1 } }
      )
      .toArray();

    // Extract keywords from titles
    const wordCounts = new Map<string, { count: number; category: string }>();

    for (const article of articles) {
      const words = (article.title as string)
        .toLowerCase()
        .replace(/[^a-zA-Z0-9\s]/g, "")
        .split(/\s+/)
        .filter((w) => w.length > 3 && !STOP_WORDS.has(w));

      const seen = new Set<string>();
      for (const word of words) {
        if (seen.has(word)) continue;
        seen.add(word);

        const existing = wordCounts.get(word);
        if (existing) {
          existing.count++;
        } else {
          wordCounts.set(word, {
            count: 1,
            category: article.category as string,
          });
        }
      }
    }

    // Sort by count and take top 10
    const trending = [...wordCounts.entries()]
      .filter(([, v]) => v.count >= 2)
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([word, data]) => ({
        tag: word.charAt(0).toUpperCase() + word.slice(1),
        count: data.count,
        category: data.category,
      }));

    return NextResponse.json({ tags: trending });
  } catch (error) {
    console.error("[API] Tags error:", error);
    return NextResponse.json({ tags: [] });
  }
}
