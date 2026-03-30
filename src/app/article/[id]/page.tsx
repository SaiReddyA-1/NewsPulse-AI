"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { use } from "react";
import Navbar from "@/components/ui/Navbar";
import {
  ArrowLeft,
  ExternalLink,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Share2,
  Volume2,
  VolumeX,
  Pause,
  Play,
  Sparkles,
  Loader2,
  Bookmark,
  BookmarkCheck,
  Languages,
} from "lucide-react";
import { useTTS } from "@/lib/useTTS";
import { useLanguage } from "@/components/LanguageProvider";
import type { Article } from "@/lib/types";

function getCredibilityInfo(score: number) {
  if (score >= 70)
    return {
      icon: ShieldCheck,
      label: "High Credibility",
      color: "var(--success)",
      bg: "rgba(34,197,94,0.1)",
    };
  if (score >= 40)
    return {
      icon: Shield,
      label: "Medium Credibility",
      color: "var(--warning)",
      bg: "rgba(234,179,8,0.1)",
    };
  return {
    icon: ShieldAlert,
    label: "Low Credibility",
    color: "var(--danger)",
    bg: "rgba(239,68,68,0.1)",
  };
}

function formatDate(date: string | Date) {
  return new Date(date).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatTime(date: string | Date) {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function estimateReadingTime(wordCount: number) {
  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} min read`;
}

const badgeColors: Record<string, string> = {
  Politics: "badge-politics",
  Sports: "badge-sports",
  Technology: "badge-technology",
  Business: "badge-business",
  Health: "badge-health",
  World: "badge-world",
};

export default function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [aiSummary, setAiSummary] = useState<string>("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiRequested, setAiRequested] = useState(false);

  const [copied, setCopied] = useState(false);
  const { state: ttsState, play: ttsPlay, stop: ttsStop, togglePause } = useTTS();
  const { language, translate } = useLanguage();
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [translatedTitle, setTranslatedTitle] = useState<string | null>(null);
  const [translatedSummary, setTranslatedSummary] = useState<string | null>(null);
  const [translatedContent, setTranslatedContent] = useState<string | null>(null);
  const [translatedAiSummary, setTranslatedAiSummary] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isTranslated, setIsTranslated] = useState(false);

  // Fetch article
  useEffect(() => {
    async function fetchArticle() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/articles?articleId=${encodeURIComponent(id)}`);
        if (!res.ok) throw new Error("Failed to fetch article");
        const data = await res.json();
        const found = data.article || data.articles?.[0];
        if (!found) throw new Error("Article not found");
        setArticle(found);
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setLoading(false);
      }
    }
    fetchArticle();
  }, [id]);

  // Bookmark sync
  useEffect(() => {
    if (!article) return;
    const bookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
    setIsBookmarked(bookmarks.includes(article.articleId));
  }, [article]);

  // AI Summary
  const fetchAiSummary = useCallback(async () => {
    if (!article || aiLoading || aiSummary) return;
    setAiLoading(true);
    setAiRequested(true);
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: article.title,
          content: article.cleanedContent || article.summary,
          sourceName: article.sourceName,
        }),
      });
      const data = await res.json();
      const summary = data.summary || "Unable to generate summary.";
      setAiSummary(summary);
      // If already in translated mode, auto-translate the new summary
      if (isTranslated && language.code !== "en") {
        const tSummary = await translate(summary);
        setTranslatedAiSummary(tSummary || null);
      }
    } catch {
      setAiSummary("Failed to generate AI summary. Please try again.");
    } finally {
      setAiLoading(false);
    }
  }, [article, aiLoading, aiSummary, isTranslated, language.code, translate]);

  // Voice reader — prefer translated text when active
  const getReadText = useCallback(() => {
    if (!article) return "";
    if (isTranslated) {
      const parts = [translatedTitle || article.title];
      if (translatedSummary) parts.push(translatedSummary);
      else if (translatedContent) parts.push(translatedContent);
      return parts.join(". ");
    }
    const parts = [article.title];
    if (article.summary) parts.push(article.summary);
    else if (article.cleanedContent) parts.push(article.cleanedContent.substring(0, 1500));
    return parts.join(". ");
  }, [article, isTranslated, translatedTitle, translatedSummary, translatedContent]);

  const toggleBookmark = useCallback(() => {
    if (!article) return;
    const bookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
    const next = bookmarks.includes(article.articleId)
      ? bookmarks.filter((id) => id !== article.articleId)
      : [...bookmarks, article.articleId];
    localStorage.setItem("newspulse-bookmarks", JSON.stringify(next));
    setIsBookmarked(!isBookmarked);
    fetch("/api/bookmarks", {
      method: isBookmarked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId: article.articleId }),
    }).catch(() => {});
  }, [article, isBookmarked]);

  const toggleTranslate = useCallback(async () => {
    if (!article) return;
    if (isTranslated) {
      setTranslatedTitle(null);
      setTranslatedSummary(null);
      setTranslatedContent(null);
      setTranslatedAiSummary(null);
      setIsTranslated(false);
      return;
    }
    if (language.code === "en") return;
    setIsTranslating(true);
    try {
      // Translate title, summary, article body, and AI summary in parallel
      const [tTitle, tSummary, tContent, tAiSummary] = await Promise.all([
        translate(article.title),
        article.summary ? translate(article.summary) : Promise.resolve(""),
        article.cleanedContent
          ? translate(article.cleanedContent.substring(0, 3000))
          : Promise.resolve(""),
        aiSummary ? translate(aiSummary) : Promise.resolve(""),
      ]);
      setTranslatedTitle(tTitle || null);
      setTranslatedSummary(tSummary || null);
      setTranslatedContent(tContent || null);
      setTranslatedAiSummary(tAiSummary || null);
      setIsTranslated(true);
    } catch {}
    finally { setIsTranslating(false); }
  }, [article, isTranslated, language.code, translate, aiSummary]);

  // Share helpers
  const shareUrl = typeof window !== "undefined" ? window.location.href : "";
  const shareTitle = article?.title || "Check out this article";

  const shareToTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`,
      "_blank"
    );
  };

  const shareToWhatsApp = () => {
    window.open(
      `https://wa.me/?text=${encodeURIComponent(`${shareTitle} ${shareUrl}`)}`,
      "_blank"
    );
  };

  const shareViaEmail = () => {
    window.open(
      `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`Check out this article:\n\n${shareUrl}`)}`,
      "_self"
    );
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  // --- Render ---

  if (loading) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
        </div>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="h-screen flex flex-col overflow-hidden">
        <Navbar />
        <div className="flex-1 flex flex-col items-center justify-center gap-4">
          <ShieldAlert className="w-12 h-12 text-[var(--danger)]" />
          <p className="text-lg text-[var(--text-primary)] font-medium">
            {error || "Article not found"}
          </p>
          <button
            onClick={() => router.push("/")}
            className="px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 transition text-sm font-medium"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const credInfo = getCredibilityInfo(article.credibilityScore);
  const CredIcon = credInfo.icon;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navbar />

      <main
        className="flex-1 overflow-y-auto"
        style={{ scrollbarWidth: "thin" }}
      >
        {/* Top bar with back button */}
        <div className="sticky top-0 z-10 bg-[var(--bg-primary)] border-b border-[var(--border)]">
          <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between">
            <button
              onClick={() => router.push("/")}
              className="flex items-center gap-2 text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Feed
            </button>

            <div className="flex items-center gap-2">
              {/* Translate */}
              {language.code !== "en" && (
                <button
                  onClick={toggleTranslate}
                  className={`p-2 rounded-lg border border-[var(--border)] transition ${
                    isTranslated
                      ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)]"
                  }`}
                  title={isTranslated ? "Show original" : `Translate to ${language.name}`}
                >
                  {isTranslating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Languages className="w-4 h-4" />
                  )}
                </button>
              )}

              {/* Bookmark */}
              <button
                onClick={toggleBookmark}
                className={`p-2 rounded-lg border border-[var(--border)] transition ${
                  isBookmarked
                    ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                    : "bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)]"
                }`}
                title={isBookmarked ? "Remove bookmark" : "Save article"}
              >
                {isBookmarked ? (
                  <BookmarkCheck className="w-4 h-4" />
                ) : (
                  <Bookmark className="w-4 h-4" />
                )}
              </button>

              {/* Voice Reader */}
              {ttsState === "idle" ? (
                <button
                  onClick={() =>
                    ttsPlay(
                      getReadText(),
                      isTranslated ? language.voiceLang : "en-US"
                    )
                  }
                  className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)] transition"
                  title="Read aloud"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              ) : ttsState === "loading" ? (
                <button
                  onClick={ttsStop}
                  className="p-2 rounded-lg border border-[var(--primary)] bg-[var(--primary)]/10 text-[var(--primary)] transition"
                  title="Loading audio..."
                >
                  <Loader2 className="w-4 h-4 animate-spin" />
                </button>
              ) : (
                <>
                  <button
                    onClick={togglePause}
                    className="p-2 rounded-lg border border-[var(--primary)] bg-[var(--primary)] text-white hover:opacity-90 transition"
                    title={ttsState === "paused" ? "Resume" : "Pause"}
                  >
                    {ttsState === "paused" ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                  </button>
                  <button
                    onClick={ttsStop}
                    className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--danger)] hover:bg-[var(--bg-sidebar)] transition"
                    title="Stop"
                  >
                    <VolumeX className="w-4 h-4" />
                  </button>
                </>
              )}

              {/* Share dropdown */}
              <ShareMenu
                onTwitter={shareToTwitter}
                onWhatsApp={shareToWhatsApp}
                onEmail={shareViaEmail}
                onCopy={copyLink}
                copied={copied}
              />
            </div>
          </div>
        </div>

        {/* Article content */}
        <article className="max-w-3xl mx-auto px-6 py-8">
          {/* Category + Reading time */}
          <div className="flex items-center gap-3 mb-4">
            <span
              className={`badge text-xs ${badgeColors[article.category] || "badge-world"}`}
            >
              {article.category}
            </span>
            <span className="flex items-center gap-1 text-xs text-[var(--text-muted)]">
              <Clock className="w-3.5 h-3.5" />
              {estimateReadingTime(article.wordCount)}
            </span>
          </div>

          {/* Title */}
          <h1 className="text-3xl font-bold text-[var(--text-primary)] leading-tight mb-4">
            {translatedTitle || article.title}
          </h1>

          {/* Meta: author, source, date */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--text-secondary)] mb-6 pb-6 border-b border-[var(--border)]">
            {article.author && (
              <span className="font-medium text-[var(--text-primary)]">
                {article.author}
              </span>
            )}
            <span>{article.sourceName}</span>
            <span className="text-[var(--text-muted)]">
              {formatDate(article.publishedAt)} at{" "}
              {formatTime(article.publishedAt)}
            </span>
          </div>

          {/* Credibility Score */}
          <div
            className="flex items-center gap-3 p-4 rounded-xl mb-6"
            style={{ backgroundColor: credInfo.bg }}
          >
            <CredIcon
              className="w-5 h-5 shrink-0"
              style={{ color: credInfo.color }}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className="text-sm font-semibold"
                  style={{ color: credInfo.color }}
                >
                  {article.credibilityScore}% &mdash; {credInfo.label}
                </span>
              </div>
              {article.credibilityReasons.length > 0 && (
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  {article.credibilityReasons.join(" | ")}
                </p>
              )}
            </div>
            {article.isFakeFlagged && (
              <span className="px-2 py-0.5 text-xs font-bold rounded bg-[var(--danger)] text-white">
                FLAGGED
              </span>
            )}
          </div>

          {/* Hero image */}
          {article.imageUrl && (
            <div className="rounded-xl overflow-hidden mb-8">
              <img
                src={article.imageUrl}
                alt={article.title}
                className="w-full h-auto max-h-[400px] object-cover"
              />
            </div>
          )}

          {/* Summary */}
          {article.summary && (
            <div className="mb-6 p-4 bg-[var(--bg-sidebar)] rounded-xl border border-[var(--border)]">
              <p className="text-xs font-semibold text-[var(--primary)] uppercase tracking-wide mb-2">Summary</p>
              <p className="text-[var(--text-primary)] leading-relaxed text-[15px]">{translatedSummary || article.summary}</p>
            </div>
          )}

          {/* Full Article Content */}
          <div className="prose-custom mb-8">
            <div className="text-[var(--text-primary)] leading-[1.8] whitespace-pre-line text-[16px]">
              {isTranslated && translatedContent
                ? translatedContent
                : article.cleanedContent || "No content available."}
            </div>
            {/* Show remainder of original content if translation was truncated */}
            {isTranslated && translatedContent && article.cleanedContent && article.cleanedContent.length > 3000 && (
              <div className="mt-4 pt-4 border-t border-[var(--border)]">
                <p className="text-xs text-[var(--text-muted)] mb-2 italic">
                  Showing first 3000 characters translated · remaining in original
                </p>
                <div className="text-[var(--text-secondary)] leading-[1.8] whitespace-pre-line text-[15px] opacity-80">
                  {article.cleanedContent.substring(3000)}
                </div>
              </div>
            )}
          </div>

          {/* Word count */}
          <div className="text-xs text-[var(--text-muted)] mb-8">
            {article.wordCount.toLocaleString()} words
          </div>

          {/* AI Summary Section */}
          <div className="card p-6 mb-8">
            <div className="flex items-center gap-2 mb-4">
              <div className="p-2 rounded-lg bg-[var(--primary)]/10">
                <Sparkles className="w-5 h-5 text-[var(--primary)]" />
              </div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                AI Summary
              </h2>
            </div>

            {!aiRequested ? (
              <div className="text-center py-4">
                <p className="text-sm text-[var(--text-muted)] mb-3">
                  Get an AI-powered summary with key insights
                </p>
                <button
                  onClick={fetchAiSummary}
                  className="px-5 py-2 bg-[var(--primary)] text-white rounded-lg hover:opacity-90 transition text-sm font-medium inline-flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" />
                  Generate Summary
                </button>
              </div>
            ) : aiLoading ? (
              <div className="flex items-center gap-3 py-4">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--primary)]" />
                <span className="text-sm text-[var(--text-secondary)]">
                  Analyzing article...
                </span>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                {(isTranslated && translatedAiSummary) ? translatedAiSummary : aiSummary}
              </p>
            )}
          </div>

          {/* Read Full Article button */}
          <a
            href={article.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[var(--primary)] text-white rounded-xl hover:opacity-90 transition font-medium text-sm mb-12"
          >
            <ExternalLink className="w-4 h-4" />
            Read Full Article on {article.sourceName}
          </a>
        </article>
      </main>
    </div>
  );
}

/* ─── Share Menu Component ─────────────────────────────────── */

function ShareMenu({
  onTwitter,
  onWhatsApp,
  onEmail,
  onCopy,
  copied,
}: {
  onTwitter: () => void;
  onWhatsApp: () => void;
  onEmail: () => void;
  onCopy: () => void;
  copied: boolean;
}) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="p-2 rounded-lg border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)] transition"
        title="Share"
      >
        <Share2 className="w-4 h-4" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-lg overflow-hidden z-50">
          <button
            onClick={() => {
              onTwitter();
              setOpen(false);
            }}
            className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-sidebar)] transition flex items-center gap-3"
          >
            <span>&#120143;</span>
            Twitter / X
          </button>
          <button
            onClick={() => {
              onWhatsApp();
              setOpen(false);
            }}
            className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-sidebar)] transition flex items-center gap-3"
          >
            <span className="text-green-500">&#9742;</span>
            WhatsApp
          </button>
          <button
            onClick={() => {
              onEmail();
              setOpen(false);
            }}
            className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-sidebar)] transition flex items-center gap-3"
          >
            <span>&#9993;</span>
            Email
          </button>
          <button
            onClick={() => {
              onCopy();
              setOpen(false);
            }}
            className="w-full px-4 py-2.5 text-left text-sm text-[var(--text-primary)] hover:bg-[var(--bg-sidebar)] transition flex items-center gap-3"
          >
            <span>{copied ? "✓" : "🔗"}</span>
            {copied ? "Copied!" : "Copy Link"}
          </button>
        </div>
      )}
    </div>
  );
}
