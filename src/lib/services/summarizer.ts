/**
 * News summarization service using Groq LLM.
 * Supports batch summarization: multiple articles in a single API call.
 */

import Groq from "groq-sdk";
import { config } from "../config";

let groqClient: Groq | null = null;

function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: config.groqApiKey });
  return groqClient;
}

/**
 * Summarize a single article (fallback, prefer batchSummarizeArticles)
 */
export async function summarizeArticle(
  title: string,
  content: string
): Promise<string> {
  const results = await batchSummarizeArticles([{ title, content }]);
  return results[0];
}

/**
 * Batch summarize up to 5 articles in a SINGLE API call.
 * Returns array of summaries in same order as input.
 */
export async function batchSummarizeArticles(
  articles: { title: string; content: string }[]
): Promise<string[]> {
  if (!config.groqApiKey || articles.length === 0) {
    return articles.map((a) => extractiveSummary(a.content));
  }

  try {
    const groq = getGroq();

    // Build batch prompt - truncate content more aggressively for batches
    const maxContentLen = Math.floor(2000 / articles.length);
    const articleList = articles
      .map((a, i) => `[ARTICLE ${i + 1}]\nTitle: ${a.title}\nContent: ${a.content.substring(0, maxContentLen)}`)
      .join("\n\n---\n\n");

    const response = await groq.chat.completions.create({
      model: config.groqModelName,
      messages: [
        {
          role: "system",
          content: `You are a professional news summarizer. For each article, generate a concise 2-3 sentence summary.

Rules:
- Be factual and objective
- Include key entities (people, organizations, locations)
- Do NOT start with "The article..." or "This article..."
- Write in present tense for recent events

Respond with a JSON array of summary strings. Example for 2 articles:
["Summary of article 1 here.", "Summary of article 2 here."]

IMPORTANT: Return exactly ${articles.length} summaries in order. Just the JSON array, nothing else.`,
        },
        { role: "user", content: articleList },
      ],
      temperature: 0.3,
      max_tokens: articles.length * 150,
    });

    const text = response.choices[0]?.message?.content?.trim() || "[]";

    try {
      const parsed = JSON.parse(text);
      if (Array.isArray(parsed) && parsed.length === articles.length) {
        return parsed.map((s: string, i: number) =>
          (typeof s === "string" && s.length > 10) ? s : extractiveSummary(articles[i].content)
        );
      }
    } catch {
      // Try to extract summaries from numbered list format
      const summaries = text
        .split(/\[\d+\]|\d+\.|---/)
        .map((s) => s.trim())
        .filter((s) => s.length > 20);

      if (summaries.length >= articles.length) {
        return summaries.slice(0, articles.length);
      }
    }

    // Fallback
    console.warn("[Summarizer] Could not parse batch response, using extractive");
    return articles.map((a) => extractiveSummary(a.content));
  } catch (error) {
    console.warn("[Summarizer] Batch Groq error, using extractive fallback:", (error as Error).message);
    return articles.map((a) => extractiveSummary(a.content));
  }
}

/**
 * Simple extractive summary fallback (first 2-3 sentences)
 */
function extractiveSummary(content: string): string {
  const sentences = content
    .replace(/([.!?])\s+/g, "$1|")
    .split("|")
    .filter((s) => s.trim().length > 20);

  return sentences.slice(0, 3).join(" ").trim() || content.substring(0, 200);
}
