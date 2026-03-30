/**
 * News classification service using Groq LLM (zero-shot).
 * Supports batch classification: multiple articles in a single API call.
 */

import Groq from "groq-sdk";
import { config, type NewsCategory } from "../config";

let groqClient: Groq | null = null;

function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: config.groqApiKey });
  return groqClient;
}

const VALID_CATEGORIES = config.categories as readonly string[];

/**
 * Classify a single article (fallback, prefer batchClassifyArticles)
 */
export async function classifyArticle(
  title: string,
  content: string
): Promise<NewsCategory> {
  const results = await batchClassifyArticles([{ title, content }]);
  return results[0];
}

/**
 * Batch classify up to 10 articles in a SINGLE API call.
 * Returns array of categories in same order as input.
 */
export async function batchClassifyArticles(
  articles: { title: string; content: string }[]
): Promise<NewsCategory[]> {
  if (!config.groqApiKey || articles.length === 0) {
    return articles.map((a) => inferCategoryFromKeywords(a.title, a.content));
  }

  try {
    const groq = getGroq();

    // Build batch prompt
    const articleList = articles
      .map((a, i) => `[${i + 1}] Title: ${a.title}\nContent: ${a.content.substring(0, 200)}`)
      .join("\n\n");

    const response = await groq.chat.completions.create({
      model: config.groqModelName,
      messages: [
        {
          role: "system",
          content: `You are a news classifier. Classify each article into exactly ONE category:
Politics, Sports, Technology, Business, Health, World

Respond with ONLY a JSON array of categories in order. Example for 3 articles:
["Technology","Sports","Politics"]

No explanations. Just the JSON array.`,
        },
        { role: "user", content: articleList },
      ],
      temperature: 0.1,
      max_tokens: articles.length * 20,
    });

    const text = response.choices[0]?.message?.content?.trim() || "[]";

    // Parse JSON array response
    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length === articles.length) {
        return parsed.map((cat: string, i: number) => {
          const match = VALID_CATEGORIES.find(
            (c) => c.toLowerCase() === (cat || "").toLowerCase()
          );
          return (match as NewsCategory) || inferCategoryFromKeywords(articles[i].title, articles[i].content);
        });
      }
    } catch {
      // Try extracting categories from non-JSON response
      const lines = text.split(/[\n,\[\]"]+/).filter((l) => l.trim());
      if (lines.length >= articles.length) {
        return articles.map((a, i) => {
          const match = VALID_CATEGORIES.find(
            (c) => c.toLowerCase() === (lines[i] || "").trim().toLowerCase()
          );
          return (match as NewsCategory) || inferCategoryFromKeywords(a.title, a.content);
        });
      }
    }

    // Fallback: keyword classification
    console.warn("[Classifier] Could not parse batch response, using keywords");
    return articles.map((a) => inferCategoryFromKeywords(a.title, a.content));
  } catch (error) {
    console.warn("[Classifier] Batch Groq error, using keyword fallback:", (error as Error).message);
    return articles.map((a) => inferCategoryFromKeywords(a.title, a.content));
  }
}

/**
 * Keyword-based fallback classifier (no API needed)
 */
function inferCategoryFromKeywords(
  title: string,
  content: string
): NewsCategory {
  const text = `${title} ${content}`.toLowerCase();

  const categoryKeywords: Record<NewsCategory, string[]> = {
    Politics: [
      "election", "president", "congress", "senate", "government", "policy",
      "democrat", "republican", "vote", "legislation", "minister", "parliament",
      "political", "campaign", "diplomat", "law", "regulation",
    ],
    Sports: [
      "game", "match", "score", "player", "team", "championship", "league",
      "tournament", "coach", "athlete", "football", "soccer", "basketball",
      "cricket", "tennis", "olympic", "medal", "stadium", "win", "defeat",
    ],
    Technology: [
      "tech", "software", "app", "ai", "artificial intelligence", "startup",
      "google", "apple", "microsoft", "amazon", "data", "cyber", "robot",
      "algorithm", "cloud", "digital", "chip", "semiconductor", "gadget",
    ],
    Business: [
      "market", "stock", "economy", "company", "ceo", "revenue", "profit",
      "investment", "bank", "trade", "finance", "billion", "million",
      "acquisition", "ipo", "startup", "growth", "inflation", "gdp",
    ],
    Health: [
      "health", "medical", "doctor", "hospital", "disease", "virus", "vaccine",
      "treatment", "patient", "cancer", "drug", "mental health", "covid",
      "symptom", "therapy", "clinical", "surgery", "nutrition", "fitness",
    ],
    World: [
      "war", "conflict", "international", "global", "nation", "country",
      "united nations", "refugee", "crisis", "earthquake", "flood",
      "climate", "disaster", "humanitarian", "peace", "treaty", "border",
    ],
  };

  let bestCategory: NewsCategory = "World";
  let bestScore = 0;

  for (const [category, keywords] of Object.entries(categoryKeywords)) {
    const score = keywords.reduce(
      (sum, keyword) => sum + (text.includes(keyword) ? 1 : 0),
      0
    );
    if (score > bestScore) {
      bestScore = score;
      bestCategory = category as NewsCategory;
    }
  }

  return bestCategory;
}
