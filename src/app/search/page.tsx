"use client";

import { useState, useEffect, Suspense, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import ArticleCard from "@/components/dashboard/ArticleCard";
import ChatWidget from "@/components/chat/ChatWidget";
import { Search, Loader2 } from "lucide-react";
import type { Article } from "@/lib/types";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen">
          <Navbar />
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
          </div>
        </div>
      }
    >
      <SearchPageContent />
    </Suspense>
  );
}

function SearchPageContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>("");
  const [results, setResults] = useState<{ article: Article; score: number }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const categories = ["Politics", "Sports", "Technology", "Business", "Health", "World"];

  const handleSearch = useCallback(
    async (searchQuery?: string, searchCategory?: string) => {
      const q = searchQuery || query;
      if (!q.trim()) return;

      setIsLoading(true);
      setHasSearched(true);

      try {
        const params = new URLSearchParams({ q, limit: "30" });
        const cat = searchCategory !== undefined ? searchCategory : category;
        if (cat) params.set("category", cat);

        const res = await fetch(`/api/search?${params}`);
        const data = await res.json();
        setResults(data.results || []);
      } catch (error) {
        console.error("Search failed:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [query, category]
  );

  useEffect(() => {
    if (initialQuery) handleSearch(initialQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    if (query.trim()) {
      handleSearch(query, newCat);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="card p-6 mb-8">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
          >
            <div className="flex gap-3 mb-4">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search for news, topics, events..."
                  className="w-full px-4 py-3 pl-11 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
                />
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="px-6 py-3 bg-[var(--primary)] text-white rounded-xl hover:bg-[var(--primary-dark)] transition disabled:opacity-50 font-medium"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "Search"}
              </button>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs text-[var(--text-muted)]">Category:</span>
              <button
                type="button"
                onClick={() => handleCategoryChange("")}
                className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                  !category
                    ? "bg-[var(--primary)] text-white"
                    : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:bg-[var(--border)]"
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => handleCategoryChange(c)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition ${
                    category === c
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:bg-[var(--border)]"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </form>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
        ) : hasSearched ? (
          <>
            <p className="text-sm text-[var(--text-muted)] mb-4">
              {results.length} result{results.length !== 1 ? "s" : ""} for
              &ldquo;{query}&rdquo;
              {category && ` in ${category}`}
            </p>
            <div className="space-y-3">
              {results.map((r) => (
                <ArticleCard
                  key={r.article.articleId}
                  article={r.article}
                  variant="small"
                />
              ))}
            </div>
            {results.length === 0 && (
              <div className="text-center py-12">
                <p className="text-[var(--text-muted)]">
                  No results found. Try different keywords or remove the category filter.
                </p>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <Search className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
            <p className="text-[var(--text-secondary)]">
              Search for news articles by keyword, topic, or event.
            </p>
          </div>
        )}
      </div>

      <ChatWidget />
    </div>
  );
}
