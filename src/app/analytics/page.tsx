"use client";

import { useState, useEffect } from "react";
import Navbar from "@/components/ui/Navbar";
import ChatWidget from "@/components/chat/ChatWidget";
import {
  Newspaper,
  Zap,
  Shield,
  BarChart3,
  TrendingUp,
  Database,
} from "lucide-react";

interface AnalyticsData {
  totalArticles: number;
  todayArticles: number;
  avgCredibility: number;
  categoryCounts: Record<string, number>;
  topSources: { name: string; count: number }[];
  vectorStats: { totalDocuments: number; isInMemory: boolean };
}

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .catch(console.error)
      .finally(() => setIsLoading(false));
  }, []);

  const maxCategoryCount = Math.max(
    ...Object.values(data?.categoryCounts || { x: 1 })
  );

  const categoryColors: Record<string, string> = {
    Politics: "#2563eb",
    Sports: "#16a34a",
    Technology: "#7c3aed",
    Business: "#d97706",
    Health: "#db2777",
    World: "#0284c7",
  };

  return (
    <div className="min-h-screen">
      <Navbar />

      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="text-2xl font-bold text-[var(--text-primary)] mb-6 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-[var(--primary)]" />
          Analytics Dashboard
        </h1>

        {isLoading ? (
          <div className="grid grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-24" />
            ))}
          </div>
        ) : (
          <>
            {/* Metric Cards */}
            <div className="grid grid-cols-4 gap-4 mb-8">
              <MetricCard
                icon={<Newspaper className="w-5 h-5 text-[var(--primary)]" />}
                label="Total Articles"
                value={data?.totalArticles || 0}
              />
              <MetricCard
                icon={<Zap className="w-5 h-5 text-yellow-500" />}
                label="Today's Articles"
                value={data?.todayArticles || 0}
              />
              <MetricCard
                icon={<Shield className="w-5 h-5 text-green-500" />}
                label="Avg Credibility"
                value={`${data?.avgCredibility || 0}%`}
              />
              <MetricCard
                icon={<Database className="w-5 h-5 text-purple-500" />}
                label="Vector Index"
                value={data?.vectorStats?.totalDocuments || 0}
                subtitle={
                  data?.vectorStats?.isInMemory ? "In-Memory" : "OpenSearch"
                }
              />
            </div>

            <div className="grid grid-cols-2 gap-6">
              {/* Category Distribution */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-4 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4" />
                  Articles by Category
                </h3>
                <div className="space-y-3">
                  {Object.entries(data?.categoryCounts || {}).map(
                    ([category, count]) => (
                      <div key={category}>
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-medium">{category}</span>
                          <span className="text-[var(--text-muted)]">
                            {count}
                          </span>
                        </div>
                        <div className="h-3 bg-[var(--bg-sidebar)] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${(count / maxCategoryCount) * 100}%`,
                              backgroundColor:
                                categoryColors[category] || "#94a3b8",
                            }}
                          />
                        </div>
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Top Sources */}
              <div className="card p-6">
                <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-4">
                  Top News Sources
                </h3>
                <div className="space-y-2">
                  {(data?.topSources || []).map((source, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[var(--bg-sidebar)] transition"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-[var(--text-muted)] w-5">
                          #{i + 1}
                        </span>
                        <span className="text-sm font-medium">
                          {source.name}
                        </span>
                      </div>
                      <span className="text-sm text-[var(--text-muted)]">
                        {source.count} articles
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <ChatWidget />
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  subtitle,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  subtitle?: string;
}) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3 mb-2">
        <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]">{icon}</div>
      </div>
      <p className="text-2xl font-bold text-[var(--text-primary)]">{value}</p>
      <p className="text-xs text-[var(--text-muted)] uppercase mt-1">
        {label}
      </p>
      {subtitle && (
        <p className="text-xs text-[var(--primary)] mt-0.5">{subtitle}</p>
      )}
    </div>
  );
}
