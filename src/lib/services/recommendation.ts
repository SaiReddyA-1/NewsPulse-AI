/**
 * Simple recommendation engine using MongoDB queries.
 * Returns trending and category-based recommendations.
 */

import { getArticlesCollection } from "../db/mongodb";
import type { Article } from "../types";

/**
 * Get trending articles (recent + high credibility)
 */
export async function getTrendingArticles(
  limit: number = 10
): Promise<Article[]> {
  const collection = await getArticlesCollection();

  const articles = await collection
    .find({ credibilityScore: { $gte: 50 } })
    .sort({ publishedAt: -1, credibilityScore: -1 })
    .limit(limit)
    .toArray();

  return articles as unknown as Article[];
}

/**
 * Get recommendations based on a category
 */
export async function getRecommendationsByCategory(
  category: string,
  limit: number = 6
): Promise<Article[]> {
  const collection = await getArticlesCollection();

  const articles = await collection
    .find({ category } as Record<string, unknown>)
    .sort({ publishedAt: -1 })
    .limit(limit)
    .toArray();

  return articles as unknown as Article[];
}
