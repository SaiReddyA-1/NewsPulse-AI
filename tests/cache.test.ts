import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";

// Minimal in-memory localStorage so the browser cache can run under node:test.
class MemoryStorage {
  private store = new Map<string, string>();
  getItem(k: string) {
    return this.store.has(k) ? this.store.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.store.set(k, v);
  }
  removeItem(k: string) {
    this.store.delete(k);
  }
}

const g = globalThis as any;
g.localStorage = new MemoryStorage();

const cache = await import("../src/lib/cache.ts");

function article(id: string, category: string, publishedAt: string): any {
  return { articleId: id, category, publishedAt, title: id };
}

beforeEach(() => {
  g.localStorage = new MemoryStorage();
});

test("empty cache returns null and counts as stale", () => {
  assert.equal(cache.getCachedArticles(), null);
  assert.equal(cache.isCacheStale(), true);
});

test("cached articles come back newest first", () => {
  cache.cacheArticles([
    article("a", "Sports", "2026-03-01T00:00:00Z"),
    article("b", "Sports", "2026-03-03T00:00:00Z"),
    article("c", "Sports", "2026-03-02T00:00:00Z"),
  ]);
  const ids = cache.getCachedArticles()!.map((a: any) => a.articleId);
  assert.deepEqual(ids, ["b", "c", "a"]);
});

test("category filter only returns matching articles", () => {
  cache.cacheArticles([
    article("a", "Sports", "2026-03-01T00:00:00Z"),
    article("b", "Health", "2026-03-02T00:00:00Z"),
  ]);
  const ids = cache.getCachedArticles("Health")!.map((a: any) => a.articleId);
  assert.deepEqual(ids, ["b"]);
});

test("caching the same articleId twice overwrites instead of duplicating", () => {
  cache.cacheArticles([article("a", "Sports", "2026-03-01T00:00:00Z")]);
  cache.cacheArticles([{ ...article("a", "Sports", "2026-03-01T00:00:00Z"), title: "new" }]);
  const all = cache.getCachedArticles()!;
  assert.equal(all.length, 1);
  assert.equal((all[0] as any).title, "new");
  assert.equal(cache.getCacheStats().totalCached, 1);
});

test("fresh cache is not stale, an old one is", () => {
  cache.cacheArticles([article("a", "World", "2026-03-01T00:00:00Z")]);
  assert.equal(cache.isCacheStale(), false);
  const old = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
  cache.cacheArticles([article("b", "World", "2026-03-02T00:00:00Z")], old);
  assert.equal(cache.isCacheStale(), true);
});

test("corrupt localStorage data is treated as an empty cache", () => {
  g.localStorage.setItem("newspulse-articles-cache", "{not json");
  g.localStorage.setItem("newspulse-cache-meta", "{not json");
  assert.equal(cache.getCachedArticles(), null);
  assert.equal(cache.isCacheStale(), true);
});

test("clearCache removes articles and metadata", () => {
  cache.cacheArticles([article("a", "World", "2026-03-01T00:00:00Z")]);
  cache.clearCache();
  assert.equal(cache.getCachedArticles(), null);
  assert.equal(cache.getCacheStats().lastFetchedAt, null);
});

test("fetchDelta does nothing without a prior cache", async () => {
  let called = false;
  g.fetch = async () => {
    called = true;
    return { json: async () => ({}) };
  };
  assert.deepEqual(await cache.fetchDelta(), []);
  assert.equal(called, false);
});

test("fetchDelta merges new articles and sends the last fetch time", async () => {
  cache.cacheArticles([article("a", "World", "2026-03-01T00:00:00Z")], "2026-03-05T00:00:00.000Z");
  let url = "";
  g.fetch = async (u: string) => {
    url = u;
    return {
      json: async () => ({
        articles: [article("b", "World", "2026-03-06T00:00:00Z")],
        timestamp: "2026-03-06T00:00:00.000Z",
      }),
    };
  };
  const added = await cache.fetchDelta();
  assert.equal(added.length, 1);
  assert.match(url, /since=2026-03-05T00%3A00%3A00.000Z/);
  assert.equal(cache.getCacheStats().totalCached, 2);
  assert.equal(cache.getCacheStats().lastFetchedAt, "2026-03-06T00:00:00.000Z");
});

test("fetchDelta swallows network errors", async () => {
  cache.cacheArticles([article("a", "World", "2026-03-01T00:00:00Z")]);
  g.fetch = async () => {
    throw new Error("offline");
  };
  assert.deepEqual(await cache.fetchDelta(), []);
  assert.equal(cache.getCacheStats().totalCached, 1);
});

test("syncDeletions skips when the last sync was recent", async () => {
  cache.cacheArticles([article("a", "World", "2026-03-01T00:00:00Z")]);
  let called = false;
  g.fetch = async () => {
    called = true;
    return { json: async () => ({ articleIds: [] }) };
  };
  assert.equal(await cache.syncDeletions(), 0);
  assert.equal(called, false);
});

test("syncDeletions removes articles the server no longer has", async () => {
  cache.cacheArticles([
    article("a", "World", "2026-03-01T00:00:00Z"),
    article("b", "World", "2026-03-02T00:00:00Z"),
  ]);
  // Age the last sync so the interval check passes.
  const meta = JSON.parse(g.localStorage.getItem("newspulse-cache-meta"));
  meta.lastSyncAt = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  g.localStorage.setItem("newspulse-cache-meta", JSON.stringify(meta));

  g.fetch = async () => ({ json: async () => ({ articleIds: ["b"] }) });
  assert.equal(await cache.syncDeletions(), 1);
  const ids = cache.getCachedArticles()!.map((a: any) => a.articleId);
  assert.deepEqual(ids, ["b"]);
});
