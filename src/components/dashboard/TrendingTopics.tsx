"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Flame, TrendingUp } from "lucide-react";

interface Tag {
  tag: string;
  count: number;
  category: string;
}

export default function TrendingTopics() {
  const router = useRouter();
  const [tags, setTags] = useState<Tag[]>([]);

  useEffect(() => {
    fetch("/api/tags")
      .then((r) => r.json())
      .then((data) => setTags(data.tags || []))
      .catch(() => {});
  }, []);

  return (
    <div className="card p-4">
      <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3 flex items-center gap-2">
        <TrendingUp className="w-4 h-4 text-[var(--primary)]" />
        Trending Topics
      </h3>
      <div className="space-y-1">
        {tags.length === 0 ? (
          <p className="text-sm text-[var(--text-muted)]">
            Fetching trends...
          </p>
        ) : (
          tags.map((t, i) => (
            <button
              key={i}
              onClick={() => router.push(`/search?q=${encodeURIComponent(t.tag)}`)}
              className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[var(--bg-sidebar)] transition text-left"
            >
              <span className="text-sm font-medium text-[var(--primary)]">
                #{t.tag}
              </span>
              <Flame className="w-4 h-4 text-orange-400" />
            </button>
          ))
        )}
      </div>
    </div>
  );
}
