/**
 * Two-phase ingestion pipeline:
 *
 * Phase 1 (FAST - ~5 seconds): Fetch → Deduplicate → Keyword classify → Extractive summary → Heuristic credibility → Store
 *   - No API calls. Articles appear on dashboard immediately.
 *
 * Phase 2 (BACKGROUND - ~2 min): Batch AI classify → Batch AI summarize → Update in DB
 *   - Upgrades keyword categories and extractive summaries with AI.
 *   - Runs in background, doesn't block the user.
 */

import { fetchFromNewsAPI, fetchFromRSS, processRawArticle } from "./ingestion";
import { batchClassifyArticles } from "./classifier";
import { batchSummarizeArticles } from "./summarizer";
import { analyzeCredibility } from "./fake-detector";
import { getArticlesCollection } from "../db/mongodb";
import type { Article, IngestionResult } from "../types";

const CLASSIFY_BATCH_SIZE = 10;
const SUMMARIZE_BATCH_SIZE = 5;
const DELAY_BETWEEN_CALLS = 2200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Simple keyword classifier (inline, no API)
function quickClassify(title: string, content: string): Article["category"] {
  const text = `${title} ${content}`.toLowerCase();
  const scores: Record<string, number> = {
    Politics: 0, Sports: 0, Technology: 0, Business: 0, Health: 0, World: 0,
  };
  const kw: Record<string, string[]> = {
    Politics: ["election","president","congress","senate","government","policy","democrat","republican","vote","minister","parliament","political","law"],
    Sports: ["game","match","score","player","team","championship","league","tournament","coach","football","soccer","basketball","cricket","tennis","olympic"],
    Technology: ["tech","software","app","ai","artificial intelligence","startup","google","apple","microsoft","data","cyber","robot","algorithm","cloud","digital"],
    Business: ["market","stock","economy","company","ceo","revenue","profit","investment","bank","trade","finance","billion","million","acquisition"],
    Health: ["health","medical","doctor","hospital","disease","virus","vaccine","treatment","patient","cancer","drug","mental health","therapy","surgery"],
    World: ["war","conflict","international","global","nation","united nations","refugee","crisis","earthquake","flood","climate","disaster","humanitarian"],
  };
  for (const [cat, words] of Object.entries(kw)) {
    scores[cat] = words.reduce((s, w) => s + (text.includes(w) ? 1 : 0), 0);
  }
  const best = Object.entries(scores).sort((a, b) => b[1] - a[1])[0];
  return (best[1] > 0 ? best[0] : "World") as Article["category"];
}

// Quick extractive summary (no API)
function quickSummary(content: string): string {
  const sentences = content.replace(/([.!?])\s+/g, "$1|").split("|").filter((s) => s.trim().length > 20);
  return sentences.slice(0, 3).join(" ").trim() || content.substring(0, 200);
}

/**
 * Phase 1: Fast ingestion - no API calls, articles appear instantly.
 */
export async function runIngestionPipeline(): Promise<IngestionResult> {
  console.log("\n========================================");
  console.log("  NewsPulse AI - Fast Ingestion (Phase 1)");
  console.log("========================================\n");

  const result: IngestionResult = { total: 0, new: 0, duplicates: 0, errors: 0, articles: [] };

  try {
    // Step 1: Fetch
    console.log("[Pipeline] Fetching articles...");
    const [newsApiArticles, rssArticles] = await Promise.all([
      fetchFromNewsAPI().catch((e) => { console.warn("[Pipeline] NewsAPI:", e.message); return []; }),
      fetchFromRSS().catch((e) => { console.warn("[Pipeline] RSS:", e.message); return []; }),
    ]);

    const rawArticles = [...newsApiArticles, ...rssArticles];
    result.total = rawArticles.length;
    console.log(`[Pipeline] Fetched ${rawArticles.length} raw articles`);

    if (rawArticles.length === 0) return result;

    // Step 2: Deduplicate
    const collection = await getArticlesCollection();
    const existingUrls = new Set(
      (await collection.find({}, { projection: { url: 1 } }).toArray()).map((a) => a.url)
    );

    const newRawArticles = rawArticles.filter((a) => {
      if (existingUrls.has(a.url)) { result.duplicates++; return false; }
      return true;
    });

    console.log(`[Pipeline] ${newRawArticles.length} new, ${result.duplicates} duplicates`);
    if (newRawArticles.length === 0) return result;

    // Step 3: Clean + instant classify/summarize/credibility (NO API calls)
    console.log("[Pipeline] Processing with keyword fallbacks (no API)...");
    const processedArticles: Article[] = [];

    for (const raw of newRawArticles) {
      try {
        const processed = await processRawArticle(raw);
        if (processed.cleanedContent.length < 50) { result.errors++; continue; }

        const category = quickClassify(processed.title, processed.cleanedContent);
        const summary = quickSummary(processed.cleanedContent);
        const credibility = await analyzeCredibility(
          processed.title, processed.cleanedContent, processed.sourceName, processed.author
        );

        processedArticles.push({
          ...processed,
          category,
          summary,
          credibilityScore: credibility.score,
          credibilityReasons: credibility.reasons,
          isFakeFlagged: credibility.isFlagged,
        });
      } catch { result.errors++; }
    }

    // Step 4: Store immediately
    if (processedArticles.length > 0) {
      console.log(`[Pipeline] Storing ${processedArticles.length} articles...`);
      for (let i = 0; i < processedArticles.length; i += 50) {
        const batch = processedArticles.slice(i, i + 50);
        await collection.insertMany(batch.map((a) => ({ ...a })), { ordered: false }).catch((e) => {
          if ((e as { code?: number }).code !== 11000) console.error("Store error:", (e as Error).message);
        });
      }
    }

    result.new = processedArticles.length;
    result.articles = processedArticles.map((a) => a.title);

    console.log(`[Pipeline] Phase 1 done! ${result.new} articles stored with keyword classification.`);

    // Step 5: Kick off Phase 2 in background (AI upgrade)
    if (processedArticles.length > 0) {
      const articleIds = processedArticles.map((a) => a.articleId);
      // Fire and forget - don't await
      upgradeWithAI(articleIds).catch((e) => console.error("[Pipeline] Phase 2 error:", e.message));
      console.log("[Pipeline] Phase 2 (AI upgrade) started in background...");
    }

    console.log("========================================");
    console.log(`  Total: ${result.total} | New: ${result.new} | Dupes: ${result.duplicates} | Errors: ${result.errors}`);
    console.log("========================================\n");

    return result;
  } catch (error) {
    console.error("[Pipeline] Fatal error:", (error as Error).message);
    throw error;
  }
}

/**
 * Phase 2: Background AI upgrade - batch classify and summarize.
 * Updates articles already stored in DB with better AI-generated data.
 */
async function upgradeWithAI(articleIds: string[]): Promise<void> {
  console.log(`[AI Upgrade] Starting for ${articleIds.length} articles...`);

  const collection = await getArticlesCollection();
  const articles = await collection
    .find({ articleId: { $in: articleIds } })
    .toArray() as unknown as Article[];

  if (articles.length === 0) return;

  // Batch classify
  console.log(`[AI Upgrade] Classifying in batches of ${CLASSIFY_BATCH_SIZE}...`);
  for (let i = 0; i < articles.length; i += CLASSIFY_BATCH_SIZE) {
    const batch = articles.slice(i, i + CLASSIFY_BATCH_SIZE);
    try {
      const categories = await batchClassifyArticles(
        batch.map((a) => ({ title: a.title, content: a.cleanedContent }))
      );
      // Update each article's category in DB
      const bulkOps = batch.map((a, j) => ({
        updateOne: {
          filter: { articleId: a.articleId },
          update: { $set: { category: categories[j] } },
        },
      }));
      await collection.bulkWrite(bulkOps);
      console.log(`[AI Upgrade] Classified ${Math.min(i + CLASSIFY_BATCH_SIZE, articles.length)}/${articles.length}`);
    } catch (e) {
      console.error("[AI Upgrade] Classify batch error:", (e as Error).message);
      if ((e as Error).message?.includes("429")) await wait(30000);
    }
    await wait(DELAY_BETWEEN_CALLS);
  }

  // Batch summarize
  console.log(`[AI Upgrade] Summarizing in batches of ${SUMMARIZE_BATCH_SIZE}...`);
  for (let i = 0; i < articles.length; i += SUMMARIZE_BATCH_SIZE) {
    const batch = articles.slice(i, i + SUMMARIZE_BATCH_SIZE);
    try {
      const summaries = await batchSummarizeArticles(
        batch.map((a) => ({ title: a.title, content: a.cleanedContent }))
      );
      const bulkOps = batch.map((a, j) => ({
        updateOne: {
          filter: { articleId: a.articleId },
          update: { $set: { summary: summaries[j] } },
        },
      }));
      await collection.bulkWrite(bulkOps);
      console.log(`[AI Upgrade] Summarized ${Math.min(i + SUMMARIZE_BATCH_SIZE, articles.length)}/${articles.length}`);
    } catch (e) {
      console.error("[AI Upgrade] Summarize batch error:", (e as Error).message);
      if ((e as Error).message?.includes("429")) await wait(30000);
    }
    await wait(DELAY_BETWEEN_CALLS);
  }

  console.log(`[AI Upgrade] Complete! ${articles.length} articles upgraded with AI.`);
}
