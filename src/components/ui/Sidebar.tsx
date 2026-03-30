"use client";

import {
  Landmark,
  Trophy,
  Cpu,
  Briefcase,
  Heart,
  Globe,
} from "lucide-react";

const categories = [
  { name: "Politics", icon: Landmark, color: "#2563eb" },
  { name: "Sports", icon: Trophy, color: "#16a34a" },
  { name: "Technology", icon: Cpu, color: "#7c3aed" },
  { name: "Business", icon: Briefcase, color: "#d97706" },
  { name: "Health", icon: Heart, color: "#db2777" },
  { name: "World", icon: Globe, color: "#0284c7" },
];

interface SidebarProps {
  activeCategory: string | null;
  onCategoryChange: (category: string | null) => void;
}

export default function Sidebar({
  activeCategory,
  onCategoryChange,
}: SidebarProps) {
  return (
    <aside className="w-56 shrink-0">
      <div className="card p-4">
        <h3 className="text-sm font-semibold text-[var(--text-secondary)] uppercase tracking-wider mb-3">
          Categories
        </h3>
        <nav className="space-y-1">
          <button
            onClick={() => onCategoryChange(null)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
              activeCategory === null
                ? "bg-[var(--primary)] text-white"
                : "text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)]"
            }`}
          >
            All News
          </button>
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isActive = activeCategory === cat.name;
            return (
              <button
                key={cat.name}
                onClick={() => onCategoryChange(cat.name)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? "bg-[var(--primary)] text-white"
                    : "text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)]"
                }`}
              >
                <Icon
                  className="w-4 h-4"
                  style={{ color: isActive ? "white" : cat.color }}
                />
                {cat.name}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
