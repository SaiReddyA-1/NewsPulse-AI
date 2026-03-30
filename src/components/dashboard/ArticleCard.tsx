"use client";

import { useState, useEffect, useRef } from "react";
import { ExternalLink, Shield, ShieldAlert, ShieldCheck, MessageCircle, Bookmark, BookmarkCheck, Share2, Volume2, VolumeX, Clock, Mail, Copy, Check, Languages, Loader2 } from "lucide-react";
import type { Article } from "@/lib/types";
import { useLanguage } from "@/components/LanguageProvider";
import { useTTS } from "@/lib/useTTS";

interface ArticleCardProps {
  article: Article;
  variant?: "large" | "medium" | "small";
  onAskAI?: (article: Article) => void;
}

const categoryBadgeClass: Record<string, string> = {
  Politics: "badge-politics",
  Sports: "badge-sports",
  Technology: "badge-technology",
  Business: "badge-business",
  Health: "badge-health",
  World: "badge-world",
};

const PLACEHOLDER_COLORS: Record<string, string> = {
  Politics: "from-blue-500 to-blue-700",
  Sports: "from-green-500 to-green-700",
  Technology: "from-purple-500 to-purple-700",
  Business: "from-amber-500 to-amber-700",
  Health: "from-pink-500 to-pink-700",
  World: "from-cyan-500 to-cyan-700",
};

const PLACEHOLDER_LABELS: Record<string, string> = {
  Politics: "POLITICS",
  Sports: "SPORTS",
  Technology: "TECH",
  Business: "BUSINESS",
  Health: "HEALTH",
  World: "WORLD",
};

function ArticleImage({
  src,
  alt,
  category,
  className,
}: {
  src: string | null;
  alt: string;
  category: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    const gradient = PLACEHOLDER_COLORS[category] || "from-gray-500 to-gray-700";
    const label = PLACEHOLDER_LABELS[category] || "NEWS";
    return (
      <div className={`bg-gradient-to-br ${gradient} flex items-center justify-center ${className || ""}`}>
        <span className="text-white/30 text-3xl font-black tracking-widest">{label}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className={className || ""}
      onError={() => setFailed(true)}
    />
  );
}

// Reading time estimator
function getReadingTime(wordCount: number): string {
  const minutes = Math.max(1, Math.ceil(wordCount / 200));
  return `${minutes} min read`;
}

// Share menu component
function ShareMenu({ article, onClose }: { article: Article; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [onClose]);

  const shareText = `${article.title} - ${article.sourceName} | NewsPulse AI`;
  const shareUrl = typeof window !== "undefined"
    ? `${window.location.origin}/article/${article.articleId}`
    : article.url;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => { setCopied(false); onClose(); }, 1200);
  };

  return (
    <div ref={menuRef} className="share-menu">
      <a href={`https://wa.me/?text=${encodeURIComponent(shareText + "\n" + shareUrl)}`} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-green-500 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
        WhatsApp
      </a>
      <a href={`mailto:?subject=${encodeURIComponent(article.title)}&body=${encodeURIComponent(`Check out this article: ${article.title}\n\nSource: ${article.sourceName}\n${shareUrl}`)}`}>
        <Mail className="w-4 h-4 text-blue-500" />
        Email
      </a>
      <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
        X (Twitter)
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer">
        <svg viewBox="0 0 24 24" className="w-4 h-4 text-blue-600 fill-current"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
        Facebook
      </a>
      <button onClick={handleCopy}>
        {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
        {copied ? "Copied!" : "Copy Link"}
      </button>
    </div>
  );
}


// Translation hook for article content
function useTranslateArticle() {
  const { language, translate } = useLanguage();
  const [translatedTitle, setTranslatedTitle] = useState<string | null>(null);
  const [translatedSummary, setTranslatedSummary] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const lastLang = useRef("");

  const translateArticle = async (title: string, summary: string | null) => {
    if (language.code === "en") {
      setTranslatedTitle(null);
      setTranslatedSummary(null);
      return;
    }

    // Already translated for this language
    if (lastLang.current === language.code && translatedTitle) return;

    setIsTranslating(true);
    try {
      const [tTitle, tSummary] = await Promise.all([
        translate(title),
        summary ? translate(summary) : Promise.resolve(null),
      ]);
      setTranslatedTitle(tTitle);
      setTranslatedSummary(tSummary);
      lastLang.current = language.code;
    } catch {
      // Keep original
    } finally {
      setIsTranslating(false);
    }
  };

  const reset = () => {
    setTranslatedTitle(null);
    setTranslatedSummary(null);
    lastLang.current = "";
  };

  return { translatedTitle, translatedSummary, isTranslating, translateArticle, reset, isActive: !!translatedTitle };
}

// Bookmark hook
function useBookmark(articleId: string) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    const bookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
    setIsBookmarked(bookmarks.includes(articleId));
  }, [articleId]);

  const toggle = () => {
    const bookmarks: string[] = JSON.parse(localStorage.getItem("newspulse-bookmarks") || "[]");
    let updated: string[];
    if (bookmarks.includes(articleId)) {
      updated = bookmarks.filter((id) => id !== articleId);
      setIsBookmarked(false);
    } else {
      updated = [...bookmarks, articleId];
      setIsBookmarked(true);
      setAnimating(true);
      setTimeout(() => setAnimating(false), 300);
    }
    localStorage.setItem("newspulse-bookmarks", JSON.stringify(updated));

    // Also sync to server if logged in
    fetch("/api/bookmarks", {
      method: isBookmarked ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ articleId }),
    }).catch(() => {});
  };

  return { isBookmarked, animating, toggle };
}

// Action buttons toolbar for article cards
function ArticleActions({
  article, onAskAI, compact = false,
  onTranslate, isTranslating = false, isTranslated = false,
  speakText, speakLang = "en-US",
}: {
  article: Article; onAskAI?: (a: Article) => void; compact?: boolean;
  onTranslate?: () => void; isTranslating?: boolean; isTranslated?: boolean;
  speakText?: string; speakLang?: string;
}) {
  const [showShare, setShowShare] = useState(false);
  const { language } = useLanguage();
  const { state: ttsState, play: ttsPlay, stop: ttsStop } = useTTS();
  const { isBookmarked, animating, toggle: toggleBookmark } = useBookmark(article.articleId);

  const textToSpeak = speakText || `${article.title}. ${article.summary || article.cleanedContent.substring(0, 500)}`;

  const btnClass = compact
    ? "p-1 rounded-full hover:bg-[var(--bg-sidebar)] transition"
    : "p-1.5 rounded-full hover:bg-[var(--bg-sidebar)] transition";
  const iconSize = compact ? "w-3.5 h-3.5" : "w-4 h-4";

  return (
    <div className="article-actions flex items-center gap-0.5 relative" onClick={(e) => e.stopPropagation()}>
      {/* Translate */}
      {language.code !== "en" && onTranslate && (
        <button onClick={onTranslate} className={btnClass} title={isTranslated ? "Show original" : `Translate to ${language.name}`}>
          {isTranslating ? (
            <Loader2 className={`${iconSize} text-[var(--primary)] animate-spin`} />
          ) : (
            <Languages className={`${iconSize} ${isTranslated ? "text-[var(--primary)]" : "text-[var(--text-muted)]"}`} />
          )}
        </button>
      )}

      {/* Voice Reader */}
      <button
        onClick={() => ttsState === "idle" ? ttsPlay(textToSpeak, speakLang) : ttsStop()}
        className={btnClass}
        title={ttsState === "idle" ? `Read aloud` : "Stop reading"}
      >
        {ttsState === "loading" ? (
          <Loader2 className={`${iconSize} text-[var(--primary)] animate-spin`} />
        ) : ttsState === "playing" || ttsState === "paused" ? (
          <VolumeX className={`${iconSize} text-[var(--danger)]`} />
        ) : (
          <Volume2 className={`${iconSize} text-[var(--text-muted)]`} />
        )}
      </button>

      {/* Bookmark */}
      <button onClick={toggleBookmark} className={`${btnClass} ${animating ? "bookmark-pop" : ""}`} title={isBookmarked ? "Remove bookmark" : "Bookmark"}>
        {isBookmarked ? (
          <BookmarkCheck className={`${iconSize} text-[var(--primary)]`} />
        ) : (
          <Bookmark className={`${iconSize} text-[var(--text-muted)]`} />
        )}
      </button>

      {/* Share */}
      <div className="relative">
        <button onClick={() => setShowShare(!showShare)} className={btnClass} title="Share">
          <Share2 className={`${iconSize} text-[var(--text-muted)]`} />
        </button>
        {showShare && <ShareMenu article={article} onClose={() => setShowShare(false)} />}
      </div>

      {/* Ask AI */}
      {onAskAI && (
        <button onClick={() => onAskAI(article)} className={btnClass} title="Ask AI about this">
          <MessageCircle className={`${iconSize} text-[var(--primary)]`} />
        </button>
      )}
    </div>
  );
}

export default function ArticleCard({ article, variant = "medium", onAskAI }: ArticleCardProps) {
  const { translatedTitle, translatedSummary, isTranslating, translateArticle, reset, isActive: isTranslated } = useTranslateArticle();
  const { language } = useLanguage();

  const credibilityColor =
    article.credibilityScore >= 70 ? "credibility-high"
    : article.credibilityScore >= 40 ? "credibility-medium"
    : "credibility-low";

  const CredIcon =
    article.credibilityScore >= 70 ? ShieldCheck
    : article.credibilityScore >= 40 ? Shield
    : ShieldAlert;

  const timeAgo = getTimeAgo(new Date(article.publishedAt));
  const readTime = getReadingTime(article.wordCount);

  const displayTitle = translatedTitle || article.title;
  const displaySummary = translatedSummary || article.summary;

  // Build speak text and language — use translated content if available
  const speakText = isTranslated
    ? `${translatedTitle || article.title}. ${translatedSummary || article.summary || ""}`
    : `${article.title}. ${article.summary || article.cleanedContent.substring(0, 500)}`;
  const speakLang = isTranslated ? language.voiceLang : "en-US";

  const handleTranslate = () => {
    if (isTranslated) { reset(); return; }
    translateArticle(article.title, article.summary);
  };

  if (variant === "large") {
    return (
      <div className="card block overflow-hidden group relative">
        <a href={`/article/${article.articleId}`} className="no-underline">
          <div className="relative h-56 overflow-hidden">
            <ArticleImage
              src={article.imageUrl}
              alt={article.title}
              category={article.category}
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
            <div className="absolute bottom-0 left-0 right-0 p-5 text-white">
              <div className="flex items-center gap-2 mb-2">
                <span className={`badge ${categoryBadgeClass[article.category] || "badge-world"}`}>{article.category}</span>
                <span className="text-xs text-white/70">{timeAgo}</span>
                <span className="text-xs text-white/50 flex items-center gap-0.5">
                  <Clock className="w-3 h-3" />{readTime}
                </span>
              </div>
              <h3 className="text-lg font-bold line-clamp-2">{displayTitle}</h3>
              <p className="text-sm text-white/80 line-clamp-2 mt-1">{displaySummary || article.cleanedContent.substring(0, 150)}</p>
              <div className="flex items-center justify-between mt-2 text-xs text-white/60 gap-2">
                <span className="truncate min-w-0">{article.sourceName}</span>
                <div className={`flex items-center gap-1 shrink-0 whitespace-nowrap ${credibilityColor}`}>
                  <CredIcon className="w-3.5 h-3.5" />
                  <span>{article.credibilityScore}%</span>
                </div>
              </div>
            </div>
          </div>
        </a>
        <div className="article-actions-wrap absolute top-3 right-3 z-10 rounded-full px-1 py-0.5 shadow" style={{ background: "var(--bg-card)" }}>
          <ArticleActions article={article} onAskAI={onAskAI} compact onTranslate={handleTranslate} isTranslating={isTranslating} isTranslated={isTranslated} speakText={speakText} speakLang={speakLang} />
        </div>
      </div>
    );
  }

  if (variant === "small") {
    return (
      <div className="card flex gap-3 p-3 group relative">
        <a href={`/article/${article.articleId}`} className="flex gap-3 no-underline flex-1 min-w-0">
          <ArticleImage
            src={article.imageUrl}
            alt=""
            category={article.category}
            className="w-24 h-20 rounded-lg object-cover shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className={`badge text-[10px] ${categoryBadgeClass[article.category] || "badge-world"}`}>{article.category}</span>
              <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-0.5">
                <Clock className="w-2.5 h-2.5" />{readTime}
              </span>
            </div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-2 group-hover:text-[var(--primary)] transition">{displayTitle}</h4>
            <div className="flex items-center gap-2 mt-1 text-xs text-[var(--text-muted)]">
              <span className="truncate min-w-0 max-w-[80px]">{article.sourceName}</span>
              <span className="shrink-0">·</span>
              <span className="shrink-0">{timeAgo}</span>
              <div className={`flex items-center gap-0.5 ml-auto shrink-0 whitespace-nowrap ${credibilityColor}`}>
                <CredIcon className="w-3 h-3" />
                <span>{article.credibilityScore}%</span>
              </div>
            </div>
          </div>
        </a>
        <div className="article-actions-wrap shrink-0 self-center">
          <ArticleActions article={article} onAskAI={onAskAI} compact onTranslate={handleTranslate} isTranslating={isTranslating} isTranslated={isTranslated} speakText={speakText} speakLang={speakLang} />
        </div>
      </div>
    );
  }

  // Medium
  return (
    <div className="card block overflow-hidden group relative">
      <a href={`/article/${article.articleId}`} className="no-underline">
        <div className="h-40 overflow-hidden">
          <ArticleImage
            src={article.imageUrl}
            alt={article.title}
            category={article.category}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
          />
        </div>
        <div className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <span className={`badge ${categoryBadgeClass[article.category] || "badge-world"}`}>{article.category}</span>
            <span className="text-xs text-[var(--text-muted)]">{timeAgo}</span>
            <span className="text-xs text-[var(--text-muted)] flex items-center gap-0.5 ml-auto">
              <Clock className="w-3 h-3" />{readTime}
            </span>
          </div>
          <h3 className="text-base font-bold text-[var(--text-primary)] mb-1.5 line-clamp-2 group-hover:text-[var(--primary)] transition">{displayTitle}</h3>
          <p className="text-sm text-[var(--text-secondary)] line-clamp-2 mb-3">{displaySummary || article.cleanedContent.substring(0, 120)}</p>
          <div className="flex items-center justify-between text-xs text-[var(--text-muted)] gap-2">
            <span className="flex items-center gap-1 truncate min-w-0">
              <span className="truncate">{article.sourceName}</span>
              <ExternalLink className="w-3 h-3 shrink-0" />
            </span>
            <div className={`flex items-center gap-1 shrink-0 whitespace-nowrap ${credibilityColor}`}>
              <CredIcon className="w-3.5 h-3.5" />
              <span>{article.credibilityScore}%</span>
            </div>
          </div>
        </div>
      </a>
      <div className="article-actions-wrap absolute top-3 right-3 z-10 rounded-full px-1 py-0.5 shadow" style={{ background: "var(--bg-card)" }}>
        <ArticleActions article={article} onAskAI={onAskAI} compact onTranslate={handleTranslate} isTranslating={isTranslating} isTranslated={isTranslated} speakText={speakText} speakLang={speakLang} />
      </div>
    </div>
  );
}

function getTimeAgo(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
