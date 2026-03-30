"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Calendar, ChevronLeft, ChevronRight, X,
  Sparkles, Loader2, Newspaper, BarChart2, TrendingUp, Shield,
} from "lucide-react";
import type { Article } from "@/lib/types";
import ArticleCard from "@/components/dashboard/ArticleCard";

interface DailyBriefData {
  brief: string | null;
  count: number;
  topCategories: string[];
  avgCredibility: number;
}

interface DateExplorerProps {
  isOpen: boolean;
  onClose: () => void;
  initialDate?: string;
}

function toDateStr(d: Date): string {
  return d.toISOString().split("T")[0];
}

function shiftDate(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T12:00:00");
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

function formatDate(dateStr: string) {
  const d = new Date(dateStr + "T12:00:00");
  return {
    dayName: d.toLocaleDateString("en-US", { weekday: "long" }),
    full: d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
  };
}

const CAT_CHIP: Record<string, string> = {
  Politics: "bg-purple-100 text-purple-800 border-purple-200",
  Technology: "bg-orange-100 text-orange-800 border-orange-200",
  Sports: "bg-green-100 text-green-800 border-green-200",
  Business: "bg-amber-100 text-amber-800 border-amber-200",
  Health: "bg-pink-100 text-pink-800 border-pink-200",
  World: "bg-cyan-100 text-cyan-800 border-cyan-200",
};

export default function DateExplorer({ isOpen, onClose, initialDate }: DateExplorerProps) {
  const today = toDateStr(new Date());
  const [date, setDate] = useState(initialDate || today);
  const [articles, setArticles] = useState<Article[]>([]);
  const [loadingArticles, setLoadingArticles] = useState(false);
  const [brief, setBrief] = useState<DailyBriefData | null>(null);
  const [loadingBrief, setLoadingBrief] = useState(false);
  const [activeCat, setActiveCat] = useState("All");

  const fetchAll = useCallback(async (d: string) => {
    setArticles([]);
    setBrief(null);
    setActiveCat("All");

    setLoadingArticles(true);
    setLoadingBrief(true);

    // Fetch articles and brief in parallel
    const [articlesRes, briefRes] = await Promise.allSettled([
      fetch(`/api/articles?date=${d}&limit=50&sort=credibilityScore`).then((r) => r.json()),
      fetch("/api/daily-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: d }),
      }).then((r) => r.json()),
    ]);

    setLoadingArticles(false);
    setLoadingBrief(false);

    if (articlesRes.status === "fulfilled") setArticles(articlesRes.value.articles || []);
    if (briefRes.status === "fulfilled") setBrief(briefRes.value);
  }, []);

  useEffect(() => {
    if (isOpen) fetchAll(date);
  }, [date, isOpen, fetchAll]);

  useEffect(() => {
    if (initialDate) setDate(initialDate);
  }, [initialDate]);

  useEffect(() => {
    const fn = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) document.addEventListener("keydown", fn);
    return () => document.removeEventListener("keydown", fn);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const { dayName, full } = formatDate(date);
  const isFuture = date > today;
  const isToday = date === today;
  const cats = ["All", ...Array.from(new Set(articles.map((a) => a.category))).sort()];
  const filtered = activeCat === "All" ? articles : articles.filter((a) => a.category === activeCat);

  return (
    <div className="fixed inset-0 z-[100] flex">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div
        className="relative ml-auto w-full max-w-2xl h-full bg-[var(--bg-primary)] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[var(--primary)] text-white px-6 py-4 shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2 text-sm font-bold uppercase tracking-widest opacity-80">
              <Newspaper className="w-4 h-4" />
              NewsPulse Archive
            </div>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/20 transition">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Date navigation */}
          <div className="flex items-center gap-3 mb-2">
            <button
              onClick={() => setDate(shiftDate(date, -1))}
              className="p-2 rounded-lg hover:bg-white/20 transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex-1 text-center">
              <p className="text-[11px] opacity-70 uppercase tracking-wider">{dayName}</p>
              <h2 className="text-xl font-black leading-tight">{full}</h2>
              {isToday && (
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white/20">TODAY</span>
              )}
            </div>
            <button
              onClick={() => { if (!isFuture) setDate(shiftDate(date, 1)); }}
              disabled={isFuture}
              className={`p-2 rounded-lg transition ${isFuture ? "opacity-30 cursor-not-allowed" : "hover:bg-white/20"}`}
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Date picker */}
          <div className="flex justify-center">
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className="text-xs bg-white/10 border border-white/20 rounded-lg px-3 py-1.5 text-white [color-scheme:dark] cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/40"
            />
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {/* Stats bar */}
          {!loadingArticles && articles.length > 0 && (
            <div className="flex items-center gap-5 px-6 py-2.5 border-b border-[var(--border)] bg-[var(--bg-sidebar)] text-sm">
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Newspaper className="w-3.5 h-3.5 text-[var(--primary)]" />
                <strong className="text-[var(--text-primary)]">{articles.length}</strong> articles
              </span>
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <Shield className="w-3.5 h-3.5 text-[var(--primary)]" />
                <strong className="text-[var(--text-primary)]">{brief?.avgCredibility ?? "—"}%</strong> avg cred
              </span>
              <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                <BarChart2 className="w-3.5 h-3.5 text-[var(--primary)]" />
                <strong className="text-[var(--text-primary)]">{cats.length - 1}</strong> categories
              </span>
              {brief?.topCategories && brief.topCategories.length > 0 && (
                <span className="flex items-center gap-1.5 text-[var(--text-secondary)]">
                  <TrendingUp className="w-3.5 h-3.5 text-[var(--primary)]" />
                  {brief.topCategories.slice(0, 2).join(", ")}
                </span>
              )}
            </div>
          )}

          <div className="px-6 py-4 space-y-4">
            {/* AI Daily Brief */}
            <div className="rounded-xl border border-[var(--border)] overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[var(--border)]" style={{ background: "var(--primary)" }}>
                <Sparkles className="w-3.5 h-3.5 text-white" />
                <span className="text-xs font-bold text-white uppercase tracking-wider">AI Daily Brief</span>
              </div>
              <div className="p-4 bg-[var(--bg-card)]">
                {loadingBrief ? (
                  <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
                    Generating brief for {full}...
                  </div>
                ) : brief?.brief ? (
                  <p className="text-sm text-[var(--text-primary)] leading-relaxed">{brief.brief}</p>
                ) : loadingArticles ? (
                  <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Loading articles...
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">No articles found for {full}.</p>
                )}
              </div>
            </div>

            {/* Category filter tabs */}
            {cats.length > 2 && (
              <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
                {cats.map((cat) => {
                  const count = cat === "All" ? articles.length : articles.filter((a) => a.category === cat).length;
                  return (
                    <button
                      key={cat}
                      onClick={() => setActiveCat(cat)}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                        activeCat === cat
                          ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                          : `border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--primary)] hover:text-[var(--primary)] ${CAT_CHIP[cat] ? "" : "bg-[var(--bg-card)]"}`
                      }`}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Articles */}
            {loadingArticles ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
                <p className="text-sm text-[var(--text-muted)]">Fetching news from {full}...</p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <Calendar className="w-12 h-12 text-[var(--text-muted)]" />
                <p className="text-base font-semibold text-[var(--text-primary)]">No articles found</p>
                <p className="text-sm text-[var(--text-muted)] text-center">
                  No news was saved for {full}.<br />
                  Try fetching news first or pick a different date.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 pb-6">
                {filtered.map((article) => (
                  <ArticleCard key={article.articleId} article={article} variant="medium" />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
