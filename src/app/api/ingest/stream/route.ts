import { fetchFromNewsAPI, fetchFromRSS, processRawArticle } from "@/lib/services/ingestion";
import { analyzeCredibility } from "@/lib/services/fake-detector";
import { batchClassifyArticles } from "@/lib/services/classifier";
import { batchSummarizeArticles } from "@/lib/services/summarizer";
import { getArticlesCollection } from "@/lib/db/mongodb";
import type { Article } from "@/lib/types";

// Quick keyword classifier (no API)
function quickClassify(title: string, content: string): Article["category"] {
  const text = `${title} ${content}`.toLowerCase();
  const scores: Record<string, number> = { Politics: 0, Sports: 0, Technology: 0, Business: 0, Health: 0, World: 0 };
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

function quickSummary(content: string): string {
  const sentences = content.replace(/([.!?])\s+/g, "$1|").split("|").filter((s) => s.trim().length > 20);
  return sentences.slice(0, 3).join(" ").trim() || content.substring(0, 200);
}

const CLASSIFY_BATCH_SIZE = 10;
const SUMMARIZE_BATCH_SIZE = 5;
const DELAY_BETWEEN_CALLS = 2200;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function GET() {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      function send(event: string, data: unknown) {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      }

      try {
        // Phase 1: Fetch raw articles
        send("status", { phase: "fetching", message: "Fetching from news sources..." });

        const [newsApiArticles, rssArticles] = await Promise.all([
          fetchFromNewsAPI().catch(() => []),
          fetchFromRSS().catch(() => []),
        ]);

        const rawArticles = [...newsApiArticles, ...rssArticles];
        send("status", { phase: "fetched", message: `Found ${rawArticles.length} articles`, total: rawArticles.length });

        if (rawArticles.length === 0) {
          send("done", { total: 0, new: 0, duplicates: 0, errors: 0 });
          controller.close();
          return;
        }

        // Phase 2: Deduplicate
        send("status", { phase: "deduplicating", message: "Checking for duplicates..." });
        const collection = await getArticlesCollection();
        const existingUrls = new Set(
          (await collection.find({}, { projection: { url: 1 } }).toArray()).map((a) => a.url)
        );

        const newRaw = rawArticles.filter((a) => !existingUrls.has(a.url));
        const duplicates = rawArticles.length - newRaw.length;

        send("status", {
          phase: "deduplicated",
          message: `${newRaw.length} new articles, ${duplicates} duplicates`,
          newCount: newRaw.length,
          duplicates,
        });

        if (newRaw.length === 0) {
          send("done", { total: rawArticles.length, new: 0, duplicates, errors: 0 });
          controller.close();
          return;
        }

        // Phase 3: Process and stream each article as it's ready
        send("status", { phase: "processing", message: "Processing articles..." });

        let processed = 0;
        let errors = 0;
        const storedArticleIds: string[] = [];

        for (const raw of newRaw) {
          try {
            const article = await processRawArticle(raw);
            if (article.cleanedContent.length < 50) { errors++; continue; }

            const category = quickClassify(article.title, article.cleanedContent);
            const summary = quickSummary(article.cleanedContent);
            const credibility = await analyzeCredibility(
              article.title, article.cleanedContent, article.sourceName, article.author
            );

            const fullArticle: Article = {
              ...article,
              category,
              summary,
              credibilityScore: credibility.score,
              credibilityReasons: credibility.reasons,
              isFakeFlagged: credibility.isFlagged,
            };

            // Store immediately
            try {
              await collection.insertOne({ ...fullArticle });
              storedArticleIds.push(fullArticle.articleId);
              processed++;

              // Stream this article to the frontend
              send("article", {
                article: {
                  articleId: fullArticle.articleId,
                  title: fullArticle.title,
                  sourceName: fullArticle.sourceName,
                  category: fullArticle.category,
                  summary: fullArticle.summary,
                  imageUrl: fullArticle.imageUrl,
                  url: fullArticle.url,
                  publishedAt: fullArticle.publishedAt,
                  credibilityScore: fullArticle.credibilityScore,
                  wordCount: fullArticle.wordCount,
                  isFakeFlagged: fullArticle.isFakeFlagged,
                },
                progress: { processed, total: newRaw.length, errors },
              });
            } catch (e) {
              if ((e as { code?: number }).code !== 11000) errors++;
            }
          } catch {
            errors++;
          }
        }

        send("status", {
          phase: "stored",
          message: `${processed} articles stored. Starting AI upgrade...`,
          processed,
        });

        // Phase 4: AI upgrade in background (stream progress)
        if (storedArticleIds.length > 0) {
          send("status", { phase: "ai_upgrade", message: "Upgrading with AI classification..." });

          const articles = await collection
            .find({ articleId: { $in: storedArticleIds } })
            .toArray() as unknown as Article[];

          // Batch classify
          for (let i = 0; i < articles.length; i += CLASSIFY_BATCH_SIZE) {
            const batch = articles.slice(i, i + CLASSIFY_BATCH_SIZE);
            try {
              const categories = await batchClassifyArticles(
                batch.map((a) => ({ title: a.title, content: a.cleanedContent }))
              );
              const bulkOps = batch.map((a, j) => ({
                updateOne: {
                  filter: { articleId: a.articleId },
                  update: { $set: { category: categories[j] } },
                },
              }));
              await collection.bulkWrite(bulkOps);

              send("ai_progress", {
                type: "classify",
                done: Math.min(i + CLASSIFY_BATCH_SIZE, articles.length),
                total: articles.length,
              });
            } catch (e) {
              if ((e as Error).message?.includes("429")) await wait(30000);
            }
            await wait(DELAY_BETWEEN_CALLS);
          }

          send("status", { phase: "ai_summarize", message: "Upgrading summaries with AI..." });

          // Batch summarize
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

              send("ai_progress", {
                type: "summarize",
                done: Math.min(i + SUMMARIZE_BATCH_SIZE, articles.length),
                total: articles.length,
              });
            } catch (e) {
              if ((e as Error).message?.includes("429")) await wait(30000);
            }
            await wait(DELAY_BETWEEN_CALLS);
          }
        }

        send("done", {
          total: rawArticles.length,
          new: processed,
          duplicates,
          errors,
          message: "All done! Articles are live with AI-enhanced data.",
        });
      } catch (error) {
        send("error", { message: (error as Error).message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
