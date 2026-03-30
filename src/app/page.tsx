"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import Sidebar from "@/components/ui/Sidebar";
import ArticleCard from "@/components/dashboard/ArticleCard";
import TrendingTopics from "@/components/dashboard/TrendingTopics";
import FakeNewsAlerts from "@/components/dashboard/FakeNewsAlerts";
import ChatWidget, { type AskAIContext } from "@/components/chat/ChatWidget";
import DateExplorer from "@/components/dashboard/DateExplorer";
import { Newspaper, RefreshCw, Loader2, Zap, Shield, MessageCircle, Database, ArrowUp, Calendar } from "lucide-react";
import type { Article } from "@/lib/types";
import {
  getCachedArticles,
  cacheArticles,
  isCacheStale,
  fetchDelta,
  syncDeletions,
  clearCache,
} from "@/lib/cache";

export default function Dashboard() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [chatPrompt, setChatPrompt] = useState<string | null>(null);
  const [chatArticle, setChatArticle] = useState<AskAIContext | null>(null);
  const [userPreferences, setUserPreferences] = useState<string[]>([]);
  const [localCatFilter, setLocalCatFilter] = useState("all");
  const [stats, setStats] = useState({
    totalArticles: 0,
    todayArticles: 0,
    avgCredibility: 0,
  });
  const [dateExplorerOpen, setDateExplorerOpen] = useState(false);
  const [explorerDate, setExplorerDate] = useState<string>("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isIngesting, setIsIngesting] = useState(false);
  const [ingestStatus, setIngestStatus] = useState<string>("");
  const [ingestProgress, setIngestProgress] = useState<{ processed: number; total: number } | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [isCached, setIsCached] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const observerRef = useRef<HTMLDivElement>(null);

  // Auth check - redirect to login if not authenticated
  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (!data.user) router.push("/login");
        else {
          setAuthChecked(true);
          setUserPreferences(data.user.preferences || []);
        }
      })
      .catch(() => router.push("/login"));
  }, [router]);

  // Save scroll position continuously so it survives navigation to article pages
  useEffect(() => {
    const el = document.querySelector("main");
    if (!el) return;
    const onScroll = () => {
      setShowScrollTop(el.scrollTop > 600);
      sessionStorage.setItem("newspulse-scroll", String(el.scrollTop));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  // Load from cache first for instant display, then always fetch fresh from server
  useEffect(() => {
    const cached = getCachedArticles(activeCategory);
    if (cached && cached.length > 0) {
      // Show cached data instantly — background refresh won't show spinner
      setArticles(cached.slice(0, 20));
      setHasMore(cached.length > 20);
      setIsLoading(false);
      setIsCached(true);
      fetchArticles(1, false, true); // silent = skip loading spinner
    } else {
      fetchArticles(1); // no cache — show loading skeleton
    }
    fetchStats();

    // Background sync deletions
    syncDeletions().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCategory]);

  const fetchArticles = useCallback(
    async (pageNum: number, append: boolean = false, silent: boolean = false) => {
      if (pageNum === 1 && !silent) setIsLoading(true);
      else if (pageNum > 1) setLoadingMore(true);

      try {
        const params = new URLSearchParams({
          limit: "20",
          page: pageNum.toString(),
        });
        if (activeCategory) params.set("category", activeCategory);

        const res = await fetch(`/api/articles?${params}`);
        const data = await res.json();
        const newArticles = data.articles || [];

        // Cache all fetched articles
        if (newArticles.length > 0) {
          cacheArticles(newArticles, data.timestamp);
        }

        if (append) {
          setArticles((prev) => [...prev, ...newArticles]);
        } else {
          setArticles(newArticles);
        }

        setIsCached(false);
        setHasMore(
          data.pagination
            ? data.pagination.page < data.pagination.pages
            : newArticles.length === 20
        );
      } catch (error) {
        console.error("Failed to fetch articles:", error);
        // On network error, try serving from cache
        const cached = getCachedArticles(activeCategory);
        if (cached && cached.length > 0) {
          setArticles(cached.slice(0, 20));
          setIsCached(true);
        }
      } finally {
        setIsLoading(false);
        setLoadingMore(false);
      }
    },
    [activeCategory]
  );

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch("/api/analytics");
      const data = await res.json();
      setStats({
        totalArticles: data.totalArticles || 0,
        todayArticles: data.todayArticles || 0,
        avgCredibility: data.avgCredibility || 0,
      });
    } catch {}
  }, []);

  const handleAskAI = (article: Article) => {
    setChatPrompt(null);
    setChatArticle({
      articleId: article.articleId,
      title: article.title,
      sourceName: article.sourceName,
      url: article.url,
      imageUrl: article.imageUrl,
      category: article.category,
      summary: article.summary,
      credibilityScore: article.credibilityScore,
    });
  };

  // Infinite scroll - observe within the main scroll container
  useEffect(() => {
    const mainEl = document.querySelector("main");
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore && !isLoading) {
          const nextPage = page + 1;
          setPage(nextPage);

          const cached = getCachedArticles(activeCategory);
          if (cached && cached.length > nextPage * 20) {
            const start = (nextPage - 1) * 20;
            const moreFromCache = cached.slice(start, start + 20);
            setArticles((prev) => [...prev, ...moreFromCache]);
            setHasMore(cached.length > (nextPage) * 20);
          } else {
            fetchArticles(nextPage, true);
          }
        }
      },
      { threshold: 0.1, root: mainEl }
    );

    if (observerRef.current) {
      observer.observe(observerRef.current);
    }

    return () => observer.disconnect();
  }, [hasMore, loadingMore, isLoading, page, fetchArticles, activeCategory]);

  const handleIngest = async () => {
    setIsIngesting(true);
    setIngestStatus("Connecting...");
    setIngestProgress(null);

    try {
      const res = await fetch("/api/ingest/stream");
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) throw new Error("No stream");

      let buffer = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        let eventType = "";
        for (const line of lines) {
          if (line.startsWith("event: ")) {
            eventType = line.slice(7);
          } else if (line.startsWith("data: ") && eventType) {
            try {
              const data = JSON.parse(line.slice(6));

              if (eventType === "status") {
                setIngestStatus(data.message || "");
              }

              if (eventType === "article") {
                // Article arrived - add it to the top of the list live
                setArticles((prev) => {
                  const exists = prev.some((a) => a.articleId === data.article.articleId);
                  if (exists) return prev;
                  return [data.article as Article, ...prev];
                });
                setIngestProgress(data.progress);
                setIngestStatus(`${data.progress.processed}/${data.progress.total} articles processed`);
                // Update stats live
                setStats((prev) => ({
                  ...prev,
                  totalArticles: prev.totalArticles + 1,
                  todayArticles: prev.todayArticles + 1,
                }));
              }

              if (eventType === "ai_progress") {
                setIngestStatus(
                  data.type === "classify"
                    ? `AI classifying: ${data.done}/${data.total}`
                    : `AI summarizing: ${data.done}/${data.total}`
                );
              }

              if (eventType === "done") {
                setIngestStatus(`Done! ${data.new} new, ${data.duplicates} duplicates`);
                // Refresh to get AI-upgraded data
                setTimeout(() => {
                  clearCache();
                  fetchArticles(1);
                  fetchStats();
                  setIngestStatus("");
                  setIngestProgress(null);
                }, 2000);
              }

              if (eventType === "error") {
                setIngestStatus(`Error: ${data.message}`);
              }
            } catch {}
            eventType = "";
          }
        }
      }
    } catch (e) {
      setIngestStatus(`Failed: ${(e as Error).message}`);
    } finally {
      setIsIngesting(false);
    }
  };

  const headlines = articles.slice(0, 3);
  const restArticles = articles.slice(3);

  // Sort: preferred-category articles first, then the rest
  const sortedRest =
    userPreferences.length > 0
      ? [
          ...restArticles.filter((a) => userPreferences.includes(a.category)),
          ...restArticles.filter((a) => !userPreferences.includes(a.category)),
        ]
      : restArticles;

  // Category tabs: "All" + user's preferred categories that have articles
  const availablePreferredCats = userPreferences.filter((cat) =>
    restArticles.some((a) => a.category === cat)
  );

  const filteredRest =
    localCatFilter === "all"
      ? sortedRest
      : sortedRest.filter((a) => a.category === localCatFilter);

  const mainRef = useRef<HTMLElement>(null);

  // Restore scroll position when returning from article page
  // Runs once — after articles finish loading (cache or server), not during
  const scrollRestoredRef = useRef(false);
  useEffect(() => {
    if (scrollRestoredRef.current || isLoading || articles.length === 0) return;
    const saved = sessionStorage.getItem("newspulse-scroll");
    if (!saved || saved === "0") return;
    const pos = parseInt(saved, 10);
    scrollRestoredRef.current = true;
    // Small delay lets the browser finish painting the article grid
    const t = setTimeout(() => {
      if (mainRef.current) mainRef.current.scrollTop = pos;
    }, 80);
    return () => clearTimeout(t);
  }, [articles, isLoading]);

  if (!authChecked) {
    return (
      <div className="h-screen flex items-center justify-center bg-[var(--bg-primary)]">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navbar />

      <div className="flex max-w-[1440px] mx-auto px-6 py-6 gap-6 flex-1 min-h-0 w-full">
        <Sidebar
          activeCategory={activeCategory}
          onCategoryChange={(cat) => { setActiveCategory(cat); setPage(1); }}
        />

        <main ref={mainRef} className="flex-1 min-w-0 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {/* Stats */}
          <div className="grid grid-cols-4 gap-4 mb-6">
            <StatCard
              icon={<Newspaper className="w-5 h-5 text-[var(--primary)]" />}
              label="Total Articles"
              value={stats.totalArticles}
            />
            <StatCard
              icon={<Zap className="w-5 h-5 text-yellow-500" />}
              label="Today"
              value={stats.todayArticles}
            />
            <StatCard
              icon={<Shield className="w-5 h-5 text-green-500" />}
              label="Avg Credibility"
              value={`${stats.avgCredibility}%`}
            />
            <div className="card p-4 flex items-center justify-center">
              <button
                onClick={handleIngest}
                disabled={isIngesting}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-dark)] transition disabled:opacity-50 text-sm font-medium"
              >
                {isIngesting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                {isIngesting ? "Ingesting..." : "Fetch News"}
              </button>
            </div>
          </div>

          {/* Live ingestion status bar */}
          {(isIngesting || ingestStatus) && (
            <div className="mb-4 px-4 py-3 bg-[var(--bg-sidebar)] rounded-xl border border-[var(--border)]">
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
                  {isIngesting && <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />}
                  {ingestStatus}
                </div>
                {ingestProgress && (
                  <span className="text-xs text-[var(--text-muted)]">
                    {ingestProgress.processed}/{ingestProgress.total}
                  </span>
                )}
              </div>
              {ingestProgress && (
                <div className="w-full h-1.5 bg-[var(--border)] rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[var(--primary)] rounded-full transition-all duration-300"
                    style={{ width: `${(ingestProgress.processed / ingestProgress.total) * 100}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Cache indicator */}
          {isCached && !isIngesting && (
            <div className="flex items-center gap-2 mb-4 px-3 py-2 bg-[var(--bg-sidebar)] rounded-lg text-xs text-[var(--text-muted)]">
              <Database className="w-3.5 h-3.5" />
              Showing cached articles (instant load)
            </div>
          )}

          {isLoading ? (
            <div className="space-y-4">
              <div className="skeleton h-64" />
              <div className="grid grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-52" />
                ))}
              </div>
            </div>
          ) : articles.length === 0 ? (
            <EmptyState onIngest={handleIngest} isIngesting={isIngesting} />
          ) : (
            <>
              {/* Headlines */}
              <section className="mb-8">
                <h2 className="text-xl font-bold text-[var(--text-primary)] mb-4">
                  Headlines of the Day
                </h2>
                <div className="grid grid-cols-3 gap-4" style={{ gridTemplateRows: "auto" }}>
                  {headlines[0] && (
                    <div className="col-span-2 row-span-2">
                      <ArticleCard article={headlines[0]} variant="large" onAskAI={handleAskAI} />
                    </div>
                  )}
                  {headlines.slice(1, 3).map((article) => (
                    <HeadlineSideCard key={article.articleId} article={article} onAskAI={handleAskAI} />
                  ))}
                </div>
              </section>

              {/* For You — preference-sorted, with category filter tabs */}
              {sortedRest.length > 0 && (
                <section className="mb-8">
                  {/* Header row */}
                  <div className="flex items-center justify-between mb-3">
                    <h2 className="text-xl font-bold text-[var(--text-primary)]">
                      {userPreferences.length > 0 ? "Recommended For You" : "All Articles"}
                    </h2>
                    <button
                      onClick={() => { setExplorerDate(new Date().toISOString().split("T")[0]); setDateExplorerOpen(true); }}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] border border-[var(--border)] rounded-lg hover:border-[var(--primary)] hover:text-[var(--primary)] transition bg-[var(--bg-card)]"
                      title="Browse news by date"
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Browse by Date
                    </button>
                  </div>

                  {/* Category filter tabs (only shown when user has preferences) */}
                  {availablePreferredCats.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      <button
                        onClick={() => setLocalCatFilter("all")}
                        className={`px-3 py-1 rounded-full text-xs font-medium transition border ${
                          localCatFilter === "all"
                            ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                            : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                        }`}
                      >
                        All
                      </button>
                      {availablePreferredCats.map((cat) => (
                        <button
                          key={cat}
                          onClick={() => setLocalCatFilter(cat)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition border ${
                            localCatFilter === cat
                              ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                              : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)] hover:text-[var(--primary)]"
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Article grid */}
                  <div className="grid grid-cols-3 gap-4">
                    {filteredRest.map((article) => (
                      <ArticleCard
                        key={article.articleId}
                        article={article}
                        variant="medium"
                        onAskAI={handleAskAI}
                      />
                    ))}
                  </div>
                </section>
              )}

              {/* Infinite scroll trigger */}
              <div ref={observerRef} className="py-4 text-center">
                {loadingMore && (
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--primary)] mx-auto" />
                )}
                {!hasMore && articles.length > 0 && (
                  <p className="text-sm text-[var(--text-muted)]">
                    You&apos;ve reached the end
                  </p>
                )}
              </div>
            </>
          )}
        </main>

        {/* Right Sidebar - fixed, scrolls independently */}
        <div className="w-64 shrink-0 overflow-y-auto space-y-4" style={{ scrollbarWidth: "thin" }}>
          <TrendingTopics />
          <FakeNewsAlerts />
        </div>
      </div>

      {/* Scroll to top button */}
      {showScrollTop && (
        <button
          onClick={() => document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" })}
          className="fixed bottom-6 left-6 w-11 h-11 bg-[var(--bg-card)] border border-[var(--border)] text-[var(--text-secondary)] rounded-full shadow-lg flex items-center justify-center hover:bg-[var(--bg-sidebar)] transition z-40"
          title="Back to top"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      <DateExplorer
        isOpen={dateExplorerOpen}
        onClose={() => setDateExplorerOpen(false)}
        initialDate={explorerDate || undefined}
      />

      <ChatWidget
        initialMessage={chatPrompt}
        initialArticle={chatArticle}
        onOpenDateExplorer={(date) => { setExplorerDate(date); setDateExplorerOpen(true); }}
      />
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
}) {
  return (
    <div className="card p-4 flex items-center gap-3">
      <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]">{icon}</div>
      <div>
        <p className="text-xs text-[var(--text-muted)] uppercase">{label}</p>
        <p className="text-lg font-bold text-[var(--text-primary)]">{value}</p>
      </div>
    </div>
  );
}

function EmptyState({
  onIngest,
  isIngesting,
}: {
  onIngest: () => void;
  isIngesting: boolean;
}) {
  return (
    <div className="card p-12 text-center">
      <Newspaper className="w-16 h-16 text-[var(--text-muted)] mx-auto mb-4" />
      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">
        No articles yet
      </h3>
      <p className="text-sm text-[var(--text-secondary)] mb-4">
        Click below to fetch and analyze news articles from multiple sources.
      </p>
      <button
        onClick={onIngest}
        disabled={isIngesting}
        className="px-6 py-2.5 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-dark)] transition disabled:opacity-50 font-medium"
      >
        {isIngesting ? "Ingesting..." : "Fetch News Now"}
      </button>
    </div>
  );
}

function HeadlineSideCard({
  article,
  onAskAI,
}: {
  article: Article;
  onAskAI: (a: Article) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const badgeClass: Record<string, string> = {
    Politics: "badge-politics", Sports: "badge-sports", Technology: "badge-technology",
    Business: "badge-business", Health: "badge-health", World: "badge-world",
  };
  const colors: Record<string, string> = {
    Politics: "from-blue-500 to-blue-700", Sports: "from-green-500 to-green-700",
    Technology: "from-purple-500 to-purple-700", Business: "from-amber-500 to-amber-700",
    Health: "from-pink-500 to-pink-700", World: "from-cyan-500 to-cyan-700",
  };

  const timeAgo = (() => {
    const diffMs = Date.now() - new Date(article.publishedAt).getTime();
    const m = Math.floor(diffMs / 60000);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  })();

  return (
    <div className="card flex gap-3 p-3 relative">
      <a href={article.url} target="_blank" rel="noopener noreferrer" className="no-underline flex gap-3 flex-1 min-w-0">
        {/* Image */}
        <div className="w-24 h-24 rounded-lg overflow-hidden shrink-0">
          {article.imageUrl && !imgFailed ? (
            <img src={article.imageUrl} alt="" className="w-full h-full object-cover" onError={() => setImgFailed(true)} />
          ) : (
            <div className={`w-full h-full bg-gradient-to-br ${colors[article.category] || "from-gray-500 to-gray-700"} flex items-center justify-center`}>
              <span className="text-white/30 text-xs font-black">{article.category.substring(0, 4).toUpperCase()}</span>
            </div>
          )}
        </div>
        {/* Text */}
        <div className="flex flex-col justify-between min-w-0 py-0.5">
          <div>
            <span className={`badge text-[10px] mb-1 ${badgeClass[article.category] || "badge-world"}`}>{article.category}</span>
            <h4 className="text-sm font-bold text-[var(--text-primary)] line-clamp-2 leading-tight">{article.title}</h4>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-1">
            <span className="truncate max-w-[80px]">{article.sourceName}</span>
            <span>·</span>
            <span className="shrink-0">{timeAgo}</span>
            <span className={`ml-auto shrink-0 ${article.credibilityScore >= 70 ? "credibility-high" : article.credibilityScore >= 40 ? "credibility-medium" : "credibility-low"}`}>
              {article.credibilityScore}%
            </span>
          </div>
        </div>
      </a>
      <button onClick={() => onAskAI(article)} title="Ask AI" className="absolute top-2 right-2 p-1 rounded-full hover:bg-[var(--bg-sidebar)] transition">
        <MessageCircle className="w-3.5 h-3.5 text-[var(--text-muted)]" />
      </button>
    </div>
  );
}
