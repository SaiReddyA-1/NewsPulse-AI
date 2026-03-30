"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Bell, Settings, Moon, Sun, Bookmark, Globe } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { LogoIcon, LogoText } from "@/components/ui/Logo";
import { useLanguage, LANGUAGES } from "@/components/LanguageProvider";

export default function Navbar() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { language, setLanguageCode } = useLanguage();
  const [searchQuery, setSearchQuery] = useState("");
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [user, setUser] = useState<{ username: string; avatar?: string | null } | null>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => { if (data.user) setUser(data.user); })
      .catch(() => {});
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) router.push(`/search?q=${encodeURIComponent(searchQuery)}`);
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    router.push("/login");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 bg-[var(--bg-card)] border-b border-[var(--border)] px-6 py-3">
      <div className="flex items-center justify-between max-w-[1440px] mx-auto">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <LogoIcon className="w-8 h-8 text-[var(--primary)] pulse-logo" />
          <LogoText />
        </Link>

        <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-8">
          <div className="relative">
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search news, topics, events..."
              className="w-full px-4 py-2.5 pl-11 bg-[var(--bg-sidebar)] border border-[var(--border)] rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition text-[var(--text-primary)]" />
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          </div>
        </form>

        <div className="flex items-center gap-2">
          {/* Language picker */}
          <div className="relative">
            <button onClick={() => setShowLangMenu(!showLangMenu)} className="flex items-center gap-1 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-sidebar)] transition text-sm" title="Language">
              <Globe className="w-4 h-4 text-[var(--text-secondary)]" />
              <span className="text-xs font-medium text-[var(--text-muted)]">{language.code.toUpperCase()}</span>
            </button>
            {showLangMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowLangMenu(false)} />
                <div className="absolute right-0 top-full mt-1 bg-[var(--bg-card)] border border-[var(--border)] rounded-xl shadow-lg p-1.5 z-50 w-44 max-h-72 overflow-y-auto">
                  {LANGUAGES.map((lang) => (
                    <button
                      key={lang.code}
                      onClick={() => { setLanguageCode(lang.code); setShowLangMenu(false); }}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition ${
                        language.code === lang.code
                          ? "bg-[var(--primary)] text-white"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-sidebar)]"
                      }`}
                    >
                      <span>{lang.name}</span>
                      <span className="text-xs opacity-70">{lang.nativeName}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>

          <button onClick={toggleTheme} className="p-2 rounded-lg hover:bg-[var(--bg-sidebar)] transition" title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
            {theme === "light" ? (
              <Moon className="w-5 h-5 text-[var(--text-secondary)]" />
            ) : (
              <Sun className="w-5 h-5 text-yellow-400" />
            )}
          </button>

          {user ? (
            <>
              <Link href="/bookmarks" className="p-2 rounded-lg hover:bg-[var(--bg-sidebar)] transition" title="Bookmarks">
                <Bookmark className="w-5 h-5 text-[var(--text-secondary)]" />
              </Link>
              <Link href="/notifications" className="p-2 rounded-lg hover:bg-[var(--bg-sidebar)] transition" title="Notifications">
                <Bell className="w-5 h-5 text-[var(--text-secondary)]" />
              </Link>
              <Link href="/settings" className="p-2 rounded-lg hover:bg-[var(--bg-sidebar)] transition" title="Settings">
                <Settings className="w-5 h-5 text-[var(--text-secondary)]" />
              </Link>
              <button onClick={handleLogout} className="text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 transition">Log Out</button>
              <Link href="/profile" className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center text-white text-sm font-bold" title="Profile">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.username} className="w-8 h-8 object-cover" />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-[var(--primary)] flex items-center justify-center">
                    {user.username.charAt(0).toUpperCase()}
                  </div>
                )}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="px-4 py-2 text-sm font-medium text-[var(--primary)] hover:bg-[var(--bg-sidebar)] rounded-lg transition">Sign In</Link>
              <Link href="/register" className="px-4 py-2 text-sm font-medium bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-dark)] transition">Sign Up</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
