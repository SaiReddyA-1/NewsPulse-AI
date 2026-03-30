"use client";

import { useState, useEffect } from "react";
import { ShieldAlert, AlertTriangle, ExternalLink } from "lucide-react";
import type { Article } from "@/lib/types";

export default function FakeNewsAlerts() {
  const [flagged, setFlagged] = useState<Article[]>([]);

  useEffect(() => {
    fetch("/api/articles?limit=100")
      .then((r) => r.json())
      .then((data) => {
        const articles = (data.articles || []) as Article[];
        setFlagged(
          articles
            .filter((a) => a.credibilityScore < 50)
            .sort((a, b) => a.credibilityScore - b.credibilityScore)
            .slice(0, 5)
        );
      })
      .catch(() => {});
  }, []);

  return (
    <div className="card p-4">
      <h3 className="text-sm font-semibold text-[var(--danger)] uppercase tracking-wider mb-3 flex items-center gap-2">
        <ShieldAlert className="w-4 h-4" />
        Fake News Alerts
      </h3>
      <div className="space-y-3">
        {flagged.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            No suspicious articles detected.
          </p>
        ) : (
          flagged.map((article, i) => (
            <a
              key={i}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex gap-2 text-sm no-underline group"
            >
              <AlertTriangle className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
              <div>
                <p className="text-[var(--text-primary)] font-medium line-clamp-2 group-hover:text-[var(--primary)] transition">
                  {article.title}
                </p>
                <p className="text-xs text-[var(--danger)] mt-0.5 flex items-center gap-1">
                  Credibility: {article.credibilityScore}%
                  <ExternalLink className="w-3 h-3" />
                </p>
              </div>
            </a>
          ))
        )}
      </div>
    </div>
  );
}
