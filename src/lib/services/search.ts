import { getArticlesCollection } from "../db/mongodb";
import type { Article, SearchResult } from "../types";

export async function searchArticles(
  query: string,
  limit: number = 20,
  category?: string
): Promise<SearchResult[]> {
  const collection = await getArticlesCollection();

  // Build base filter
  const baseFilter: Record<string, unknown> = {};
  if (category && category !== "All") {
    baseFilter.category = category;
  }

  // Strategy 1: MongoDB text search
  try {
    const filter = { ...baseFilter, $text: { $search: query } };
    const results = await collection
      .find(filter, { projection: { score: { $meta: "textScore" } } })
      .sort({ score: { $meta: "textScore" } })
      .limit(limit)
      .toArray();

    if (results.length > 0) {
      return results.map((doc) => ({
        article: doc as unknown as Article,
        score: (doc as unknown as Record<string, number>).score || 0,
      }));
    }
  } catch {
    // Text index might not exist yet
  }

  // Strategy 2: Regex search on title, summary, content
  const words = query.trim().split(/\s+/).filter(Boolean);
  const regexPattern = words.map((w) => `(?=.*${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`).join("");
  const regex = new RegExp(regexPattern, "i");

  const regexFilter = {
    ...baseFilter,
    $or: [
      { title: { $regex: regex } },
      { summary: { $regex: regex } },
      { cleanedContent: { $regex: regex } },
    ],
  };

  const results = await collection
    .find(regexFilter)
    .sort({ publishedAt: -1 })
    .limit(limit)
    .toArray();

  return results.map((doc) => ({
    article: doc as unknown as Article,
    score: 1,
  }));
}
