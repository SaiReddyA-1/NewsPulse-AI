"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/ui/Navbar";
import ArticleCard from "@/components/dashboard/ArticleCard";
import ChatWidget, { type AskAIContext } from "@/components/chat/ChatWidget";
import { Bookmark, Loader2 } from "lucide-react";
import type { Article } from "@/lib/types";

export default function BookmarksPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [chatArticle, setChatArticle] = useState<AskAIContext | null>(null);

  useEffect(() => {
    loadBookmarks();
  }, []);

  const handleAskAI = (article: Article) => {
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

  const loadBookmarks = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/bookmarks");
      const data = await res.json();

      if (data.articles && data.articles.length > 0) {
        setArticles(data.articles);
      } else {
        const localBookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
        if (localBookmarks.length > 0) {
          const articlesRes = await fetch("/api/articles?limit=100");
          const articlesData = await articlesRes.json();
          const allArticles: Article[] = articlesData.articles || [];
          setArticles(allArticles.filter((a: Article) => localBookmarks.includes(a.articleId)));
        }
      }
    } catch {
      const localBookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
      if (localBookmarks.length > 0) {
        try {
          const res = await fetch("/api/articles?limit=100");
          const data = await res.json();
          const allArticles: Article[] = data.articles || [];
          setArticles(allArticles.filter((a: Article) => localBookmarks.includes(a.articleId)));
        } catch {}
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Bookmark className="w-7 h-7 text-[var(--primary)]" />
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Saved Articles</h1>
          <span className="text-sm text-[var(--text-muted)] ml-2">({articles.length})</span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
          </div>
        ) : articles.length === 0 ? (
          <div className="card p-12 text-center">
            <Bookmark className="w-16 h-16 text-[var(--text-muted)] mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">No saved articles yet</h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Click the bookmark icon on any article to save it for later reading.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            {articles.map((article) => (
              <ArticleCard key={article.articleId} article={article} variant="medium" onAskAI={handleAskAI} />
            ))}
          </div>
        )}
      </div>

      <ChatWidget initialArticle={chatArticle} />
    </div>
  );
}
