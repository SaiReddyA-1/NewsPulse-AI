"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import Sidebar from "@/components/ui/Sidebar";
import {
  Bell,
  Newspaper,
  ShieldAlert,
  TrendingUp,
  Zap,
  ExternalLink,
  Clock,
} from "lucide-react";
import type { Article } from "@/lib/types";

interface Notification {
  id: string;
  type: "breaking" | "alert" | "trending" | "recommendation";
  title: string;
  description: string;
  url?: string;
  time: string;
  icon: React.ReactNode;
  color: string;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const [articlesRes, tagsRes] = await Promise.all([
          fetch("/api/articles?limit=50").then((r) => r.json()),
          fetch("/api/tags").then((r) => r.json()),
        ]);

        const articles: Article[] = articlesRes.articles || [];
        const tags = tagsRes.tags || [];
        const notifs: Notification[] = [];

        // Breaking news: latest 3 articles
        const latest = articles.slice(0, 3);
        latest.forEach((a, i) => {
          notifs.push({
            id: `breaking-${i}`,
            type: "breaking",
            title: a.title,
            description: a.summary || a.cleanedContent.substring(0, 120),
            url: a.url,
            time: getTimeAgo(new Date(a.publishedAt)),
            icon: <Zap className="w-4 h-4" />,
            color: "text-yellow-500 bg-yellow-50",
          });
        });

        // Fake news alerts
        const fakeArticles = articles
          .filter((a) => a.credibilityScore < 50)
          .slice(0, 2);
        fakeArticles.forEach((a, i) => {
          notifs.push({
            id: `alert-${i}`,
            type: "alert",
            title: `Low credibility: ${a.title}`,
            description: `Credibility score: ${a.credibilityScore}%. ${a.credibilityReasons[0] || "Review with caution."}`,
            url: a.url,
            time: getTimeAgo(new Date(a.publishedAt)),
            icon: <ShieldAlert className="w-4 h-4" />,
            color: "text-red-500 bg-red-50",
          });
        });

        // Trending topics
        tags.slice(0, 3).forEach((t: { tag: string; count: number }, i: number) => {
          notifs.push({
            id: `trending-${i}`,
            type: "trending",
            title: `#${t.tag} is trending`,
            description: `${t.count} articles mention this topic in the last 48 hours.`,
            time: "Now",
            icon: <TrendingUp className="w-4 h-4" />,
            color: "text-blue-500 bg-blue-50",
          });
        });

        // Recommendations
        const recommended = articles.filter((a) => a.credibilityScore >= 70).slice(0, 3);
        recommended.forEach((a, i) => {
          notifs.push({
            id: `rec-${i}`,
            type: "recommendation",
            title: `Recommended: ${a.title}`,
            description: a.summary || a.cleanedContent.substring(0, 100),
            url: a.url,
            time: getTimeAgo(new Date(a.publishedAt)),
            icon: <Newspaper className="w-4 h-4" />,
            color: "text-green-500 bg-green-50",
          });
        });

        setNotifications(notifs);
      } catch (error) {
        console.error("Failed to load notifications:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchNotifications();
  }, []);

  return (
    <div className="min-h-screen">
      <Navbar />
      <div className="flex max-w-[1440px] mx-auto px-6 py-6 gap-6">
        <Sidebar activeCategory={null} onCategoryChange={() => router.push("/")} />

        <main className="flex-1 max-w-3xl">
          <h1 className="text-2xl font-bold flex items-center gap-2 mb-6">
            <Bell className="w-6 h-6 text-[var(--primary)]" />
            Notifications
          </h1>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4, 5].map((i) => <div key={i} className="skeleton h-20" />)}
            </div>
          ) : notifications.length === 0 ? (
            <div className="card p-12 text-center">
              <Bell className="w-12 h-12 text-[var(--text-muted)] mx-auto mb-3" />
              <p className="text-[var(--text-muted)]">No notifications yet.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {notifications.map((notif) => (
                <div
                  key={notif.id}
                  className="card p-4 flex gap-4 items-start cursor-pointer hover:shadow-md transition"
                  onClick={() => {
                    if (notif.url) window.open(notif.url, "_blank");
                    else if (notif.type === "trending") {
                      const tag = notif.title.replace("#", "").replace(" is trending", "");
                      router.push(`/search?q=${encodeURIComponent(tag)}`);
                    }
                  }}
                >
                  <div className={`p-2 rounded-lg shrink-0 ${notif.color}`}>
                    {notif.icon}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-1">
                      {notif.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-0.5">
                      {notif.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-[var(--text-muted)] shrink-0">
                    <Clock className="w-3 h-3" />
                    {notif.time}
                  </div>
                  {notif.url && <ExternalLink className="w-4 h-4 text-[var(--text-muted)] shrink-0" />}
                </div>
              ))}
            </div>
          )}
        </main>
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
  return `${Math.floor(diffHours / 24)}d ago`;
}
