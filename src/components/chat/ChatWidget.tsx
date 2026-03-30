/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { MessageCircle, Send, X, ExternalLink, Shield, ShieldCheck, ShieldAlert, Clock, Mic, MicOff, Volume2, Loader2, Sparkles, Calendar } from "lucide-react";
import type { ChatMessage, ArticleSource } from "@/lib/types";
import { useTTS } from "@/lib/useTTS";

interface ChatArticle {
  articleId: string;
  title: string;
  sourceName: string;
  url: string;
  imageUrl: string | null;
  category: string;
  summary: string | null;
  publishedAt: string;
  credibilityScore: number;
  wordCount: number;
}

// Article context passed from cards when user clicks "Ask AI"
export interface AskAIContext {
  articleId: string;
  title: string;
  sourceName: string;
  url: string;
  imageUrl: string | null;
  category: string;
  summary: string | null;
  credibilityScore: number;
}

interface ExtendedChatMessage extends ChatMessage {
  sources?: ArticleSource[];
  articles?: ChatArticle[];
  articleContext?: AskAIContext; // Visual article card shown in user message
  dateMeta?: { date: string; label: string; count: number };
}

interface ChatWidgetProps {
  initialMessage?: string | null;
  initialArticle?: AskAIContext | null;
  onOpenDateExplorer?: (date: string) => void;
}

const categoryColors: Record<string, string> = {
  Politics: "bg-purple-100 text-purple-800",
  Sports: "bg-green-100 text-green-800",
  Technology: "bg-orange-100 text-orange-800",
  Business: "bg-amber-100 text-amber-800",
  Health: "bg-pink-100 text-pink-800",
  World: "bg-cyan-100 text-cyan-800",
};

const placeholderGradients: Record<string, string> = {
  Politics: "from-purple-500 to-purple-700",
  Sports: "from-green-500 to-green-700",
  Technology: "from-orange-500 to-orange-700",
  Business: "from-amber-500 to-amber-700",
  Health: "from-pink-500 to-pink-700",
  World: "from-cyan-500 to-cyan-700",
};

// Strip markdown formatting for clean chat display
function cleanMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")  // **bold** → bold
    .replace(/\*(.*?)\*/g, "$1")       // *italic* → italic
    .replace(/#{1,6}\s/g, "")          // ### headers → plain
    .replace(/`(.*?)`/g, "$1")         // `code` → code
    .replace(/\[(.*?)\]\(.*?\)/g, "$1") // [link](url) → link text
    .trim();
}

function ChatArticleCard({ article }: { article: ChatArticle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const readTime = Math.max(1, Math.ceil(article.wordCount / 200));
  const CredIcon = article.credibilityScore >= 70 ? ShieldCheck : article.credibilityScore >= 40 ? Shield : ShieldAlert;
  const credColor = article.credibilityScore >= 70 ? "text-green-600" : article.credibilityScore >= 40 ? "text-yellow-600" : "text-red-500";

  return (
    <div className="flex-shrink-0 w-56 rounded-lg border border-[var(--border)] overflow-hidden hover:shadow-md transition bg-[var(--bg-card)]">
      <div className="h-28 overflow-hidden relative">
        {article.imageUrl && !imgFailed ? (
          <img src={article.imageUrl} alt="" className="w-full h-full object-cover"
            onError={() => setImgFailed(true)} />
        ) : (
          <div className={`w-full h-full bg-gradient-to-br ${placeholderGradients[article.category] || "from-gray-500 to-gray-700"} flex items-center justify-center`}>
            <span className="text-white/30 text-xs font-black">{article.category.substring(0, 4).toUpperCase()}</span>
          </div>
        )}
        <span className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-full text-[9px] font-semibold ${categoryColors[article.category] || "bg-gray-100 text-gray-800"}`}>
          {article.category}
        </span>
      </div>
      <div className="p-2.5">
        <h4 className="text-[11px] font-bold text-[var(--text-primary)] line-clamp-2 leading-tight mb-1">{article.title}</h4>
        {article.summary && (
          <p className="text-[10px] text-[var(--text-secondary)] line-clamp-2 mb-1.5">{article.summary}</p>
        )}
        <div className="flex items-center justify-between text-[9px] text-[var(--text-muted)]">
          <span className="truncate max-w-[70px]">{article.sourceName}</span>
          <div className="flex items-center gap-1.5">
            <span className="flex items-center gap-0.5"><Clock className="w-2.5 h-2.5" />{readTime}m</span>
            <span className={`flex items-center gap-0.5 ${credColor}`}>
              <CredIcon className="w-2.5 h-2.5" />{article.credibilityScore}%
            </span>
          </div>
        </div>
        <a href={article.url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1 mt-1.5 text-[10px] font-medium text-[var(--primary)] hover:underline no-underline">
          <ExternalLink className="w-2.5 h-2.5" /> Read full article
        </a>
      </div>
    </div>
  );
}

function DateBriefCard({ meta, onExplore }: { meta: { date: string; label: string; count: number }; onExplore: (date: string) => void }) {
  return (
    <div className="chat-assistant mr-auto max-w-[85%] px-3 py-2.5 mb-1">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider font-semibold mb-0.5">News Archive</p>
          <p className="text-sm font-bold text-[var(--text-primary)]">{meta.label}</p>
          <p className="text-xs text-[var(--text-muted)]">{meta.count} articles found</p>
        </div>
        <button
          onClick={() => onExplore(meta.date)}
          className="shrink-0 px-2.5 py-1.5 bg-[var(--primary)] text-white text-[10px] font-semibold rounded-lg hover:opacity-90 transition flex items-center gap-1"
        >
          <Calendar className="w-3 h-3" /> Explore
        </button>
      </div>
    </div>
  );
}

// Article card shown in the user's message bubble when they click "Ask AI"
function UserArticleCard({ article }: { article: AskAIContext }) {
  const [imgFailed, setImgFailed] = useState(false);
  const CredIcon = article.credibilityScore >= 70 ? ShieldCheck : article.credibilityScore >= 40 ? Shield : ShieldAlert;
  const credColor = article.credibilityScore >= 70 ? "text-green-400" : article.credibilityScore >= 40 ? "text-yellow-400" : "text-red-400";

  return (
    <a
      href={`/article/${article.articleId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-xl overflow-hidden border border-white/20 shadow-lg no-underline mb-2"
      style={{ background: "rgba(255,255,255,0.12)", backdropFilter: "blur(8px)" }}
    >
      {article.imageUrl && !imgFailed ? (
        <img
          src={article.imageUrl}
          alt=""
          className="w-full h-36 object-cover"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className={`w-full h-36 bg-gradient-to-br ${placeholderGradients[article.category] || "from-gray-500 to-gray-700"} flex items-center justify-center`}>
          <span className="text-white/20 text-3xl font-black tracking-widest">
            {article.category.substring(0, 4).toUpperCase()}
          </span>
        </div>
      )}
      <div className="p-3">
        <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold mb-1.5 ${categoryColors[article.category] || "bg-gray-100 text-gray-800"}`}>
          {article.category}
        </span>
        <p className="text-white text-[12px] font-bold line-clamp-2 leading-snug mb-1.5">
          {article.title}
        </p>
        <div className="flex items-center justify-between text-[10px] text-white/60">
          <span>{article.sourceName}</span>
          <span className={`flex items-center gap-0.5 ${credColor}`}>
            <CredIcon className="w-3 h-3" />
            {article.credibilityScore}%
          </span>
        </div>
      </div>
    </a>
  );
}

// Voice input hook using Web Speech API
function useVoiceInput(onResult: (text: string) => void) {
  const [isListening, setIsListening] = useState(false);
  const recognitionRef = useRef<any>(null);

  const toggleListening = () => {
    if (typeof window === "undefined") return;

    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) return;

    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }

    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = false;
    const langMap: Record<string, string> = { hi: "hi-IN", te: "te-IN", ta: "ta-IN", es: "es-ES", fr: "fr-FR", de: "de-DE", ja: "ja-JP", zh: "zh-CN", ar: "ar-SA" };
    const langCode = localStorage.getItem("newspulse-language") || "en";
    recognition.lang = langMap[langCode] || "en-US";

    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      onResult(text);
      setIsListening(false);
    };

    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
  };

  return { isListening, toggleListening };
}


export default function ChatWidget({ initialMessage, initialArticle, onOpenDateExplorer }: ChatWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { state: ttsState, play: ttsPlay, stop: ttsStop } = useTTS();
  const [messages, setMessages] = useState<ExtendedChatMessage[]>([
    { role: "assistant", content: "Hello! I'm NewsPulse AI. Ask me anything about today's news!\n\nTry:\n- \"What are the trending topics today?\"\n- \"Show me headlines from Jan 20, 2026\"\n- \"Latest technology news\"", timestamp: new Date() },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { isListening, toggleListening } = useVoiceInput((text) => {
    setInput(text);
    // Auto-send after voice input
    setTimeout(() => {
      sendMessage(text);
    }, 300);
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = useCallback(async (text?: string) => {
    const msg = text || input.trim();
    if (!msg || isLoading) return;

    const userMessage: ExtendedChatMessage = { role: "user", content: msg, timestamp: new Date() };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: msg, history: messages.slice(1) }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: data.answer || "Sorry, I couldn't process that.",
        sources: data.sources,
        articles: data.articles || undefined,
        dateMeta: data.dateMeta || undefined,
        timestamp: new Date(),
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        role: "assistant", content: "Sorry, something went wrong. Please try again.", timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [input, isLoading, messages]);

  // Send article query — shows visual card in user message then calls AI
  const sendArticleQuery = useCallback(async (article: AskAIContext) => {
    if (isLoading) return;
    const apiQuery = `Analyze this news article in depth: "${article.title}". Source: ${article.sourceName}.${article.summary ? ` Summary: ${article.summary}` : ""} Provide key facts, background context, why it matters, and find related articles from the news feed.`;

    const userMessage: ExtendedChatMessage = {
      role: "user",
      content: apiQuery,
      timestamp: new Date(),
      articleContext: article,
    };
    setMessages((prev) => [...prev, userMessage]);
    setIsLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: apiQuery, history: messages.slice(1) }),
      });
      const data = await res.json();
      setMessages((prev) => [...prev, {
        role: "assistant",
        content: data.answer || "Sorry, I couldn't process that.",
        sources: data.sources,
        articles: data.articles || undefined,
        timestamp: new Date(),
      }]);
    } catch {
      setMessages((prev) => [...prev, {
        role: "assistant", content: "Sorry, something went wrong. Please try again.", timestamp: new Date(),
      }]);
    } finally {
      setIsLoading(false);
    }
  }, [isLoading, messages]);

  useEffect(() => {
    if (initialMessage) {
      setIsOpen(true);
      setTimeout(() => sendMessage(initialMessage), 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMessage]);

  useEffect(() => {
    if (initialArticle) {
      setIsOpen(true);
      setTimeout(() => sendArticleQuery(initialArticle), 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialArticle]);

  if (!isOpen) {
    return (
      <button onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-[var(--primary)] text-white rounded-full shadow-lg flex items-center justify-center hover:bg-[var(--primary-dark)] transition z-50">
        <MessageCircle className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-6 right-6 w-[420px] h-[560px] bg-[var(--bg-card)] rounded-2xl shadow-xl border border-[var(--border)] flex flex-col z-50 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 bg-[var(--primary)] text-white rounded-t-2xl">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-5 h-5" />
          <span className="font-semibold">NewsPulse AI Chat</span>
        </div>
        <button onClick={() => setIsOpen(false)} className="p-1 hover:bg-white/20 rounded">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i}>
            {/* User message with article card context */}
            {msg.role === "user" && msg.articleContext ? (
              <div className="ml-auto" style={{ maxWidth: "85%" }}>
                <UserArticleCard article={msg.articleContext} />
                <div className="chat-user px-3 py-2 text-xs font-medium flex items-center gap-1.5 mt-1">
                  <Sparkles className="w-3 h-3" /> Analyze this article
                </div>
              </div>
            ) : (
              <div className={`max-w-[85%] px-4 py-2.5 text-sm leading-relaxed ${
                msg.role === "user" ? "chat-user ml-auto" : "chat-assistant mr-auto"
              }`}>
                {cleanMarkdown(msg.content)}
              </div>
            )}

            {/* Date brief card for date-specific queries */}
            {msg.role === "assistant" && msg.dateMeta && (
              <DateBriefCard
                meta={msg.dateMeta}
                onExplore={(d) => onOpenDateExplorer?.(d)}
              />
            )}

            {/* Speaker button for AI responses */}
            {msg.role === "assistant" && msg.content.length > 20 && (
              <button
                onClick={() => {
                  const clean = cleanMarkdown(msg.content);
                  if (ttsState !== "idle") { ttsStop(); return; }
                  const langMap: Record<string, string> = { en: "en-US", hi: "hi-IN", te: "te-IN", ta: "ta-IN", es: "es-ES", fr: "fr-FR", de: "de-DE", ja: "ja-JP", zh: "zh-CN", ar: "ar-SA" };
                  const langCode = (typeof localStorage !== "undefined" && localStorage.getItem("newspulse-language")) || "en";
                  ttsPlay(clean, langMap[langCode] || "en-US");
                }}
                className="ml-1 mt-1 p-1 rounded-full hover:bg-[var(--bg-sidebar)] transition"
                title={ttsState !== "idle" ? "Stop" : "Listen to response"}
              >
                {ttsState === "loading" ? (
                  <Loader2 className="w-3.5 h-3.5 text-[var(--primary)] animate-spin" />
                ) : (
                  <Volume2 className={`w-3.5 h-3.5 ${ttsState !== "idle" ? "text-[var(--danger)]" : "text-[var(--text-muted)]"}`} />
                )}
              </button>
            )}

            {/* Article Cards - horizontal scroll */}
            {msg.articles && msg.articles.length > 0 && (
              <div className="mt-2 ml-1">
                <p className="text-[10px] text-[var(--text-muted)] mb-1.5 font-medium uppercase tracking-wide">
                  Related Articles ({msg.articles.length})
                </p>
                <div className="flex gap-2 overflow-x-auto pb-2" style={{ scrollbarWidth: "thin" }}>
                  {msg.articles.map((article, j) => (
                    <ChatArticleCard key={j} article={article} />
                  ))}
                </div>
              </div>
            )}

            {/* Source links (only if no article cards) */}
            {msg.sources && msg.sources.length > 0 && !msg.articles && (
              <div className="mt-2 ml-1 space-y-1">
                {msg.sources.slice(0, 3).map((src, j) => (
                  <a key={j} href={src.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 text-xs text-[var(--primary)] hover:underline no-underline">
                    <ExternalLink className="w-3 h-3" />
                    {src.title.substring(0, 50)}...
                    <span className="text-[var(--text-muted)]">({src.sourceName})</span>
                  </a>
                ))}
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="chat-assistant max-w-[85%] px-4 py-2.5 text-sm mr-auto">
            <div className="flex gap-1">
              <div className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" />
              <div className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
              <div className="w-2 h-2 bg-[var(--text-muted)] rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 border-t border-[var(--border)]">
        <form onSubmit={(e) => { e.preventDefault(); sendMessage(); }} className="flex gap-2">
          <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about news, trending topics, dates..."
            className="flex-1 px-3 py-2 text-sm border border-[var(--border)] rounded-full focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
            disabled={isLoading} />
          <button type="button" onClick={toggleListening}
            className={`p-2 rounded-full transition ${isListening ? "bg-red-500 text-white" : "bg-[var(--bg-sidebar)] text-[var(--text-muted)] hover:bg-[var(--border)]"}`}
            title={isListening ? "Stop listening" : "Voice input"}>
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
          <button type="submit" disabled={isLoading || !input.trim()}
            className="p-2 bg-[var(--primary)] text-white rounded-full hover:bg-[var(--primary-dark)] transition disabled:opacity-50">
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
