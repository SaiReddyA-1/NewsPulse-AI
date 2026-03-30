/**
 * Client-side article cache using localStorage.
 * - Caches articles locally so repeated page loads are instant
 * - Delta sync: only fetches NEW articles from server
 * - Handles deletions: periodically checks server IDs and removes stale local entries
 * - Cache TTL: articles stay cached for 1 hour before a background refresh
 */

import type { Article } from "./types";

const CACHE_KEY = "newspulse-articles-cache";
const CACHE_META_KEY = "newspulse-cache-meta";
const CACHE_TTL = 60 * 60 * 1000; // 1 hour
const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes between full sync checks

interface CacheMeta {
  lastFetchedAt: string; // ISO timestamp of last full/delta fetch
  lastSyncAt: string;    // ISO timestamp of last ID sync check
  totalCached: number;
}

interface CacheData {
  articles: Record<string, Article>; // keyed by articleId
}

function getMeta(): CacheMeta | null {
  try {
    const raw = localStorage.getItem(CACHE_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setMeta(meta: CacheMeta) {
  localStorage.setItem(CACHE_META_KEY, JSON.stringify(meta));
}

function getCache(): CacheData {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? JSON.parse(raw) : { articles: {} };
  } catch {
    return { articles: {} };
  }
}

function setCache(data: CacheData) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // localStorage full - clear old data
    localStorage.removeItem(CACHE_KEY);
    localStorage.removeItem(CACHE_META_KEY);
  }
}

/**
 * Get cached articles (instant, no network).
 * Returns null if cache is empty (first visit).
 */
export function getCachedArticles(category?: string | null): Article[] | null {
  const cache = getCache();
  const articles = Object.values(cache.articles);

  if (articles.length === 0) return null;

  let filtered = articles;
  if (category) {
    filtered = articles.filter((a) => a.category === category);
  }

  // Sort by publishedAt descending
  filtered.sort(
    (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
  );

  return filtered;
}

/**
 * Check if cache needs a refresh (older than TTL).
 */
export function isCacheStale(): boolean {
  const meta = getMeta();
  if (!meta) return true;

  const age = Date.now() - new Date(meta.lastFetchedAt).getTime();
  return age > CACHE_TTL;
}

/**
 * Store articles in cache. Merges with existing cache.
 */
export function cacheArticles(articles: Article[], timestamp?: string) {
  const cache = getCache();

  for (const article of articles) {
    cache.articles[article.articleId] = article;
  }

  setCache(cache);
  setMeta({
    lastFetchedAt: timestamp || new Date().toISOString(),
    lastSyncAt: getMeta()?.lastSyncAt || new Date().toISOString(),
    totalCached: Object.keys(cache.articles).length,
  });
}

/**
 * Fetch only NEW articles since last cache update (delta sync).
 * Returns the new articles (already merged into cache).
 */
export async function fetchDelta(): Promise<Article[]> {
  const meta = getMeta();
  if (!meta) return []; // No cache = need full fetch

  try {
    const params = new URLSearchParams({
      since: meta.lastFetchedAt,
      limit: "100",
    });

    const res = await fetch(`/api/articles?${params}`);
    const data = await res.json();
    const newArticles: Article[] = data.articles || [];

    if (newArticles.length > 0) {
      cacheArticles(newArticles, data.timestamp);
    }

    return newArticles;
  } catch {
    return [];
  }
}

/**
 * Sync deletions: check which server IDs exist, remove local ones that don't.
 * Only runs every SYNC_INTERVAL to avoid unnecessary calls.
 */
export async function syncDeletions(): Promise<number> {
  const meta = getMeta();
  if (!meta) return 0;

  const timeSinceLastSync = Date.now() - new Date(meta.lastSyncAt).getTime();
  if (timeSinceLastSync < SYNC_INTERVAL) return 0;

  try {
    const res = await fetch("/api/articles?idsOnly=true");
    const data = await res.json();
    const serverIds = new Set<string>(data.articleIds || []);

    const cache = getCache();
    const localIds = Object.keys(cache.articles);
    let removed = 0;

    for (const id of localIds) {
      if (!serverIds.has(id)) {
        delete cache.articles[id];
        removed++;
      }
    }

    if (removed > 0) {
      setCache(cache);
    }

    setMeta({
      ...meta,
      lastSyncAt: new Date().toISOString(),
      totalCached: Object.keys(cache.articles).length,
    });

    return removed;
  } catch {
    return 0;
  }
}

/**
 * Clear the entire cache.
 */
export function clearCache() {
  localStorage.removeItem(CACHE_KEY);
  localStorage.removeItem(CACHE_META_KEY);
}

/**
 * Get cache stats for debugging.
 */
export function getCacheStats() {
  const meta = getMeta();
  const cache = getCache();
  return {
    totalCached: Object.keys(cache.articles).length,
    lastFetchedAt: meta?.lastFetchedAt || null,
    lastSyncAt: meta?.lastSyncAt || null,
    isStale: isCacheStale(),
  };
}
