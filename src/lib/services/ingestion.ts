import axios from "axios";
import * as cheerio from "cheerio";
import { config } from "../config";
import type { Article } from "../types";
import { createHash } from "crypto";

interface RawArticle {
  title: string;
  url: string;
  author: string | null;
  sourceName: string;
  publishedAt: string;
  content: string | null;
  imageUrl: string | null;
}

interface ScrapeResult {
  content: string | null;
  imageUrl: string | null;
}

export async function fetchFromNewsAPI(
  category?: string,
  pageSize: number = 20
): Promise<RawArticle[]> {
  if (!config.newsApiKey) {
    console.warn("[Ingestion] NEWS_API_KEY not set, skipping NewsAPI");
    return [];
  }

  try {
    const params: Record<string, string | number> = {
      apiKey: config.newsApiKey,
      language: "en",
      pageSize,
    };
    if (category) params.category = category.toLowerCase();

    // Fetch Indian headlines first, then US for international coverage
    const [indiaRes, usRes] = await Promise.allSettled([
      axios.get("https://newsapi.org/v2/top-headlines", { params: { ...params, country: "in" } }),
      axios.get("https://newsapi.org/v2/top-headlines", { params: { ...params, country: "us", pageSize: 10 } }),
    ]);

    const indiaArticles = indiaRes.status === "fulfilled" ? (indiaRes.value.data.articles || []) : [];
    const usArticles = usRes.status === "fulfilled" ? (usRes.value.data.articles || []) : [];
    const response = { data: { articles: [...indiaArticles, ...usArticles] } };

    return (response.data.articles || [])
      .filter(
        (a: Record<string, unknown>) =>
          a.title && a.url && a.title !== "[Removed]"
      )
      .map(
        (a: Record<string, string | null | { name?: string }>) => ({
          title: a.title as string,
          url: a.url as string,
          author: a.author as string | null,
          sourceName:
            (a.source as { name?: string })?.name || "Unknown",
          publishedAt:
            (a.publishedAt as string) || new Date().toISOString(),
          content: a.content as string | null,
          imageUrl: a.urlToImage as string | null,
        })
      );
  } catch (error) {
    console.error("[Ingestion] NewsAPI error:", (error as Error).message);
    return [];
  }
}

export async function fetchFromRSS(
  feedUrls?: string[]
): Promise<RawArticle[]> {
  const Parser = (await import("rss-parser")).default;
  const parser = new Parser({
    timeout: 10000,
    headers: { "User-Agent": "NewsPulse AI/1.0" },
  });

  const urls = feedUrls || config.rssFeeds;
  const articles: RawArticle[] = [];

  for (const feedUrl of urls) {
    try {
      const feed = await parser.parseURL(feedUrl);
      const sourceName = cleanSourceName(feed.title || new URL(feedUrl).hostname);

      for (const item of feed.items.slice(0, 15)) {
        if (!item.title || !item.link) continue;

        // Try to get image from RSS item
        let imageUrl: string | null =
          item.enclosure?.url ||
          extractImageFromContent(item.content || item["content:encoded"] || "") ||
          null;

        // Check for media:content or media:thumbnail
        const mediaContent =
          (item as Record<string, unknown>)["media:content"] ||
          (item as Record<string, unknown>)["media:thumbnail"];
        if (!imageUrl && mediaContent) {
          if (typeof mediaContent === "object" && mediaContent !== null) {
            const mc = mediaContent as Record<string, unknown>;
            const mcDollar = mc["$"] as Record<string, string> | undefined;
            imageUrl = mcDollar?.url || (mc.url as string) || null;
          }
        }

        articles.push({
          title: item.title,
          url: item.link,
          author: item.creator || item.author || null,
          sourceName,
          publishedAt:
            item.pubDate || item.isoDate || new Date().toISOString(),
          content: item.contentSnippet || item.content || null,
          imageUrl,
        });
      }
      console.log(
        `[Ingestion] RSS: ${feed.items.length} items from ${sourceName}`
      );
    } catch (error) {
      console.warn(
        `[Ingestion] RSS failed for ${feedUrl}: ${(error as Error).message}`
      );
    }
  }

  return articles;
}

/**
 * Scrape article page for content AND image
 */
export async function scrapeArticle(url: string): Promise<ScrapeResult> {
  try {
    const response = await axios.get(url, {
      timeout: 10000,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    const $ = cheerio.load(response.data);

    // --- Extract image ---
    let imageUrl: string | null = null;

    // Priority 1: Open Graph image (most reliable)
    imageUrl = $('meta[property="og:image"]').attr("content") || null;

    // Priority 2: Twitter card image
    if (!imageUrl) {
      imageUrl = $('meta[name="twitter:image"]').attr("content") || null;
    }

    // Priority 3: First large image in article
    if (!imageUrl) {
      $("article img, .article-body img, main img, .post-content img").each(
        (_, el) => {
          if (imageUrl) return;
          const src = $(el).attr("src") || $(el).attr("data-src");
          if (src && !src.includes("icon") && !src.includes("logo") && !src.includes("avatar")) {
            imageUrl = src;
          }
        }
      );
    }

    // Make relative URLs absolute
    if (imageUrl && !imageUrl.startsWith("http")) {
      try {
        imageUrl = new URL(imageUrl, url).href;
      } catch {
        imageUrl = null;
      }
    }

    // --- Extract content ---
    $(
      "script, style, nav, footer, header, aside, .ad, .advertisement, .social-share, .comments"
    ).remove();

    const selectors = [
      "article",
      '[role="main"]',
      ".article-body",
      ".story-body",
      ".post-content",
      ".entry-content",
      ".article-content",
      "main",
    ];

    let text = "";
    for (const selector of selectors) {
      const el = $(selector);
      if (el.length > 0) {
        // Extract paragraph by paragraph to preserve structure
        const paragraphs = el.find("p")
          .map((_, p) => $(p).text().trim())
          .get()
          .filter((p) => p.length > 15);
        if (paragraphs.length > 0) {
          text = paragraphs.join("\n\n");
        } else {
          text = el.text();
        }
        break;
      }
    }

    // Fallback: grab all <p> tags on the page
    if (!text || text.length < 100) {
      text = $("p")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter((p) => p.length > 15)
        .join("\n\n");
    }

    return {
      content: cleanText(text),
      imageUrl,
    };
  } catch (error) {
    console.warn(
      `[Ingestion] Scrape failed for ${url}: ${(error as Error).message}`
    );
    return { content: null, imageUrl: null };
  }
}

// Trim RSS feed titles like "The Hindu: Latest News today from India and the World..."
// to just the publication name: "The Hindu"
export function cleanSourceName(raw: string): string {
  if (!raw) return "Unknown";
  // Take only text before the first ":" or "|" — that's the actual publication name
  const trimmed = raw.split(/[:|]/)[0].trim();
  // Cap at 35 chars just in case
  return trimmed.length > 35 ? trimmed.substring(0, 32) + "…" : trimmed;
}

export function cleanText(text: string): string {
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-zA-Z]+;/g, " ")
    .replace(/[ \t]+/g, " ")          // collapse spaces/tabs but keep newlines
    .replace(/\n{3,}/g, "\n\n")       // max 2 consecutive newlines
    .trim();
}

export function generateArticleId(url: string): string {
  return createHash("sha256").update(url).digest("hex").substring(0, 16);
}

export async function processRawArticle(
  raw: RawArticle
): Promise<
  Omit<
    Article,
    | "summary"
    | "category"
    | "credibilityScore"
    | "credibilityReasons"
    | "isFakeFlagged"
  >
> {
  let content = raw.content || "";
  let imageUrl = raw.imageUrl;

  // Skip scraping for domains that block it (paywall/403) — use RSS content only
  const urlHostname = (() => { try { return new URL(raw.url).hostname.replace("www.", ""); } catch { return ""; } })();
  const blocked = config.noScrapeDomains.some((d) => urlHostname.endsWith(d));

  if (!blocked && (content.length < 1000 || !imageUrl)) {
    const scraped = await scrapeArticle(raw.url);
    if (scraped.content && scraped.content.length > content.length) {
      content = scraped.content;
    }
    if (!imageUrl && scraped.imageUrl) {
      imageUrl = scraped.imageUrl;
    }
  }

  const cleanedContent = cleanText(content);

  return {
    articleId: generateArticleId(raw.url),
    url: raw.url,
    title: cleanText(raw.title),
    author: raw.author,
    sourceName: raw.sourceName,
    publishedAt: new Date(raw.publishedAt),
    ingestedAt: new Date(),
    rawContent: content,
    cleanedContent,
    imageUrl,
    wordCount: cleanedContent.split(/\s+/).length,
  };
}

function extractImageFromContent(html: string): string | null {
  if (!html) return null;
  const match = html.match(/<img[^>]+src="([^"]+)"/);
  return match ? match[1] : null;
}
