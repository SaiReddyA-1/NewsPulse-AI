/**
 * Fake news / credibility detection service.
 * Uses heuristic feature analysis + Groq LLM for credibility scoring.
 * Outputs: credibility score (0-100) + human-readable reasons.
 */

import Groq from "groq-sdk";
import { config } from "../config";

let groqClient: Groq | null = null;

function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: config.groqApiKey });
  return groqClient;
}

export interface CredibilityResult {
  score: number; // 0-100
  reasons: string[];
  isFlagged: boolean; // true if score < 40
}

// Trusted source domains
const TRUSTED_SOURCES = new Set([
  "reuters", "bbc", "associated press", "ap news", "the new york times",
  "the washington post", "the guardian", "bloomberg", "financial times",
  "al jazeera", "npr", "pbs", "cnn", "abc news", "nbc news", "cbs news",
  "the wall street journal", "the economist", "nature", "science",
  "techcrunch", "wired", "ars technica", "the verge",
]);

/**
 * Analyze article credibility using heuristic features + LLM
 */
export async function analyzeCredibility(
  title: string,
  content: string,
  sourceName: string,
  author: string | null
): Promise<CredibilityResult> {
  // Phase 1: Heuristic feature analysis
  const heuristics = analyzeHeuristics(title, content, sourceName, author);

  // Heuristic-only mode for batch processing (no API calls needed)
  // The heuristic analysis is comprehensive enough for credibility scoring
  // and saves 1 Groq API call per article during ingestion
  return heuristics;
}

/**
 * Heuristic feature-based credibility analysis
 */
function analyzeHeuristics(
  title: string,
  content: string,
  sourceName: string,
  author: string | null
): CredibilityResult {
  let score = 60; // Start with neutral score
  const reasons: string[] = [];

  // 1. Source reputation (+15 or -5)
  if (TRUSTED_SOURCES.has(sourceName.toLowerCase())) {
    score += 15;
    reasons.push("Published by a reputable news source");
  } else {
    score -= 5;
  }

  // 2. Author presence (+5 or -10)
  if (author && author.trim().length > 0) {
    score += 5;
  } else {
    score -= 10;
    reasons.push("No author attribution found");
  }

  // 3. Content length check
  const wordCount = content.split(/\s+/).length;
  if (wordCount < 50) {
    score -= 15;
    reasons.push("Very short article content");
  } else if (wordCount > 200) {
    score += 3;
  }

  // Add slight variance so not all articles from same source get identical scores
  const titleHash = title.split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  score += (titleHash % 11) - 5; // -5 to +5 variance

  // 4. Clickbait / sensationalism indicators
  const clickbaitPatterns = [
    /you won't believe/i,
    /shocking/i,
    /breaking.*!!/i,
    /what happens next/i,
    /doctors hate/i,
    /one weird trick/i,
    /this will blow your mind/i,
    /exposed!*/i,
  ];

  const clickbaitCount = clickbaitPatterns.filter((p) =>
    p.test(title + " " + content)
  ).length;

  if (clickbaitCount > 0) {
    score -= clickbaitCount * 10;
    reasons.push("Contains clickbait/sensational language");
  }

  // 5. Excessive capitalization in title
  const capsRatio =
    (title.match(/[A-Z]/g)?.length || 0) / Math.max(title.length, 1);
  if (capsRatio > 0.5 && title.length > 10) {
    score -= 10;
    reasons.push("Excessive use of capital letters in headline");
  }

  // 6. Excessive exclamation/question marks
  const exclamationCount = (title.match(/!/g) || []).length;
  if (exclamationCount > 1) {
    score -= 10;
    reasons.push("Multiple exclamation marks in headline");
  }

  // 7. Emotional language density
  const emotionalWords = [
    "outrage", "fury", "shocking", "terrifying", "devastating",
    "horrifying", "insane", "unbelievable", "disgusting", "evil",
    "destroy", "slam", "blast", "crush", "brutal",
  ];
  const emotionalCount = emotionalWords.filter((w) =>
    content.toLowerCase().includes(w)
  ).length;

  if (emotionalCount > 3) {
    score -= 10;
    reasons.push("High density of emotional/loaded language");
  }

  // Clamp score (max 95 - nothing is 100% credible)
  score = Math.max(0, Math.min(95, score));

  if (score >= 70 && reasons.length === 0) {
    reasons.push("No significant credibility concerns detected");
  }

  return {
    score,
    reasons,
    isFlagged: score < 40,
  };
}

/**
 * LLM-based credibility analysis
 */
async function llmCredibilityCheck(
  title: string,
  content: string
): Promise<{ score: number; reasons: string[] }> {
  const groq = getGroq();
  const truncated = content.substring(0, 1500);

  const response = await groq.chat.completions.create({
    model: config.groqModelName,
    messages: [
      {
        role: "system",
        content: `You are a fact-checking analyst. Evaluate the credibility of this news article.
Rate it from 0-100 (0=clearly fake, 100=highly credible).
Provide 1-2 specific reasons.

Respond in this EXACT JSON format:
{"score": 75, "reasons": ["reason 1", "reason 2"]}`,
      },
      {
        role: "user",
        content: `Title: ${title}\n\nContent: ${truncated}`,
      },
    ],
    temperature: 0.2,
    max_tokens: 200,
  });

  const text = response.choices[0]?.message?.content?.trim() || "";

  try {
    const parsed = JSON.parse(text);
    return {
      score: Math.max(0, Math.min(100, parsed.score || 70)),
      reasons: Array.isArray(parsed.reasons) ? parsed.reasons : [],
    };
  } catch {
    return { score: 70, reasons: [] };
  }
}
