import type { NewsCategory } from "./config";

export interface Article {
  _id?: string;
  articleId: string;
  url: string;
  title: string;
  author: string | null;
  sourceName: string;
  publishedAt: Date;
  ingestedAt: Date;
  rawContent: string;
  cleanedContent: string;
  summary: string | null;
  category: NewsCategory | "Uncategorized";
  credibilityScore: number;
  credibilityReasons: string[];
  isFakeFlagged: boolean;
  imageUrl: string | null;
  wordCount: number;
}

export interface User {
  _id?: string;
  username: string;   // unique login identifier
  name?: string;      // display name — can be anything, non-unique
  email: string;
  passwordHash: string;
  preferences: NewsCategory[];
  avatar?: string | null;
  createdAt: Date;
}

export interface SearchResult {
  article: Article;
  score: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  sources?: ArticleSource[];
  timestamp: Date;
}

export interface ArticleSource {
  title: string;
  sourceName: string;
  url: string;
  publishedAt: string;
  category: string;
}

export interface IngestionResult {
  total: number;
  new: number;
  duplicates: number;
  errors: number;
  articles: string[];
}

export interface DashboardStats {
  totalArticles: number;
  todayArticles: number;
  avgCredibility: number;
  categoryCounts: Record<string, number>;
  topSources: { name: string; count: number }[];
  recentArticles: Article[];
}
