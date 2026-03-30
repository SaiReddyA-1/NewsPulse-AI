"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import Sidebar from "@/components/ui/Sidebar";
import { useTheme } from "@/components/ThemeProvider";
import {
  Settings,
  Bell,
  Shield,
  Palette,
  Database,
  RefreshCw,
  Loader2,
  Mail,
  Sun,
  Moon,
  Globe,
  Send,
  Check,
} from "lucide-react";

export default function SettingsPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState<{ username: string; email: string } | null>(null);
  const [notifications, setNotifications] = useState({
    breakingNews: true,
    fakeAlerts: true,
    dailyDigest: false,
    trendingTopics: true,
  });
  const [isIngesting, setIsIngesting] = useState(false);
  const [stats, setStats] = useState<{ totalArticles: number; todayArticles: number } | null>(null);

  // Email settings
  const [emailAddress, setEmailAddress] = useState("");
  const [emailFrequency, setEmailFrequency] = useState<"daily" | "weekly">("daily");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  // Language settings
  const [language, setLanguage] = useState("en");
  const languages = [
    { code: "en", label: "English" },
    { code: "hi", label: "Hindi" },
    { code: "te", label: "Telugu" },
    { code: "ta", label: "Tamil" },
    { code: "es", label: "Spanish" },
    { code: "fr", label: "French" },
    { code: "de", label: "German" },
    { code: "ja", label: "Japanese" },
    { code: "zh", label: "Chinese" },
    { code: "ar", label: "Arabic" },
  ];

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setEmailAddress(data.user.email);
          // Check subscription
          fetch(`/api/email-summary?email=${encodeURIComponent(data.user.email)}`)
            .then((r) => r.json())
            .then((sub) => {
              if (sub.subscribed) {
                setIsSubscribed(true);
                setEmailFrequency(sub.frequency || "daily");
              }
            });
        }
      });
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setStats);

    const storedLang = localStorage.getItem("newspulse-language") || "en";
    setLanguage(storedLang);
  }, []);

  const handleIngest = async () => {
    setIsIngesting(true);
    try {
      const res = await fetch("/api/ingest", { method: "POST" });
      const result = await res.json();
      alert(`Ingestion complete! New: ${result.new}, Duplicates: ${result.duplicates}, Errors: ${result.errors}`);
      const s = await fetch("/api/analytics").then((r) => r.json());
      setStats(s);
    } catch {
      alert("Ingestion failed");
    } finally {
      setIsIngesting(false);
    }
  };

  const handleEmailSubscribe = async () => {
    if (!emailAddress) return;
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await fetch("/api/email-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailAddress,
          frequency: emailFrequency,
          action: isSubscribed ? "unsubscribe" : "subscribe",
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsSubscribed(!isSubscribed);
        setEmailStatus(data.message);
      }
    } catch {
      setEmailStatus("Failed to update subscription");
    } finally {
      setEmailSending(false);
    }
  };

  const handleSendNow = async () => {
    if (!emailAddress) return;
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await fetch("/api/email-summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailAddress, frequency: emailFrequency, action: "send" }),
      });
      const data = await res.json();
      setEmailStatus(data.message || data.error);
    } catch {
      setEmailStatus("Failed to send summary");
    } finally {
      setEmailSending(false);
    }
  };

  const handleLanguageChange = (code: string) => {
    setLanguage(code);
    localStorage.setItem("newspulse-language", code);
    document.documentElement.lang = code;
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navbar />
      <div className="flex max-w-[1440px] mx-auto px-6 py-6 gap-6 flex-1 min-h-0 w-full">
        <Sidebar activeCategory={null} onCategoryChange={() => router.push("/")} />

        <main className="flex-1 max-w-3xl space-y-6 overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          <h1 className="text-2xl font-bold flex items-center gap-2 text-[var(--text-primary)]">
            <Settings className="w-6 h-6 text-[var(--primary)]" />
            Settings
          </h1>

          {/* Account */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Shield className="w-5 h-5 text-[var(--primary)]" />
              Account
            </h2>
            {user ? (
              <div className="space-y-3">
                <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
                  <span className="text-sm text-[var(--text-muted)]">Username</span>
                  <span className="text-sm font-medium text-[var(--text-primary)]">{user.username}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-[var(--border)]">
                  <span className="text-sm text-[var(--text-muted)]">Email</span>
                  <span className="text-sm font-medium text-[var(--text-primary)]">{user.email}</span>
                </div>
                <div className="flex justify-between items-center py-2">
                  <span className="text-sm text-[var(--text-muted)]">Plan</span>
                  <span className="text-sm font-medium text-[var(--primary)]">Basic Plan</span>
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)]">
                Not logged in. <a href="/login" className="text-[var(--primary)]">Sign in</a> to manage your account.
              </p>
            )}
          </div>

          {/* Appearance */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Palette className="w-5 h-5 text-[var(--primary)]" />
              Appearance
            </h2>
            <div className="flex gap-3">
              <button
                onClick={() => { if (theme !== "light") toggleTheme(); }}
                className={`flex-1 p-4 rounded-xl border-2 text-center transition ${
                  theme === "light" ? "border-[var(--primary)] bg-[var(--bg-sidebar)]" : "border-[var(--border)] bg-[var(--bg-card)]"
                }`}
              >
                <Sun className={`w-8 h-8 mx-auto mb-2 ${theme === "light" ? "text-yellow-500" : "text-[var(--text-muted)]"}`} />
                <span className="text-sm font-medium text-[var(--text-primary)]">Light</span>
              </button>
              <button
                onClick={() => { if (theme !== "dark") toggleTheme(); }}
                className={`flex-1 p-4 rounded-xl border-2 text-center transition ${
                  theme === "dark" ? "border-[var(--primary)] bg-[var(--bg-sidebar)]" : "border-[var(--border)] bg-[var(--bg-card)]"
                }`}
              >
                <Moon className={`w-8 h-8 mx-auto mb-2 ${theme === "dark" ? "text-blue-400" : "text-[var(--text-muted)]"}`} />
                <span className="text-sm font-medium text-[var(--text-primary)]">Dark</span>
              </button>
            </div>
          </div>

          {/* Language */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Globe className="w-5 h-5 text-[var(--primary)]" />
              Language
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    language === lang.code
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)] hover:bg-[var(--border)]"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-3">
              Language preference affects the voice reader and article translation (powered by browser APIs).
            </p>
          </div>

          {/* Notifications */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Bell className="w-5 h-5 text-[var(--primary)]" />
              Notifications
            </h2>
            <div className="space-y-4">
              {Object.entries(notifications).map(([key, value]) => {
                const labels: Record<string, string> = {
                  breakingNews: "Breaking News Alerts",
                  fakeAlerts: "Fake News Warnings",
                  dailyDigest: "Daily Digest Email",
                  trendingTopics: "Trending Topic Alerts",
                };
                return (
                  <div key={key} className="flex items-center justify-between py-2">
                    <span className="text-sm font-medium text-[var(--text-primary)]">{labels[key] || key}</span>
                    <button
                      onClick={() => setNotifications((prev) => ({ ...prev, [key]: !value }))}
                      className={`w-11 h-6 rounded-full transition relative ${
                        value ? "bg-[var(--primary)]" : "bg-[var(--border)]"
                      }`}
                    >
                      <div className={`w-5 h-5 bg-white rounded-full absolute top-0.5 transition-all shadow ${
                        value ? "left-5" : "left-0.5"
                      }`} />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Email Summary */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Mail className="w-5 h-5 text-[var(--primary)]" />
              Email News Summary
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-[var(--text-muted)] mb-1 block">Email Address</label>
                <input
                  type="email"
                  value={emailAddress}
                  onChange={(e) => setEmailAddress(e.target.value)}
                  placeholder="your@email.com"
                  className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-sm text-[var(--text-muted)] mb-1 block">Frequency</label>
                <div className="flex gap-3">
                  <button
                    onClick={() => setEmailFrequency("daily")}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                      emailFrequency === "daily"
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    onClick={() => setEmailFrequency("weekly")}
                    className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                      emailFrequency === "weekly"
                        ? "bg-[var(--primary)] text-white"
                        : "bg-[var(--bg-sidebar)] text-[var(--text-secondary)]"
                    }`}
                  >
                    Weekly
                  </button>
                </div>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleEmailSubscribe}
                  disabled={emailSending || !emailAddress}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm font-medium transition disabled:opacity-50 ${
                    isSubscribed
                      ? "bg-[var(--danger)] text-white hover:bg-red-600"
                      : "bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)]"
                  }`}
                >
                  {isSubscribed ? (
                    <><Bell className="w-4 h-4" /> Unsubscribe</>
                  ) : (
                    <><Check className="w-4 h-4" /> Subscribe</>
                  )}
                </button>
                <button
                  onClick={handleSendNow}
                  disabled={emailSending || !emailAddress}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[var(--bg-sidebar)] text-[var(--text-primary)] rounded-lg text-sm font-medium hover:bg-[var(--border)] transition disabled:opacity-50"
                >
                  {emailSending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send Now
                </button>
              </div>
              {emailStatus && (
                <p className="text-sm text-[var(--primary)] bg-[var(--bg-sidebar)] px-3 py-2 rounded-lg">{emailStatus}</p>
              )}
            </div>
          </div>

          {/* Data Management */}
          <div className="card p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2 text-[var(--text-primary)]">
              <Database className="w-5 h-5 text-[var(--primary)]" />
              Data Management
            </h2>
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="text-sm font-medium text-[var(--text-primary)]">Total Articles: {stats?.totalArticles || 0}</p>
                <p className="text-xs text-[var(--text-muted)]">Today: {stats?.todayArticles || 0} articles</p>
              </div>
              <button
                onClick={handleIngest}
                disabled={isIngesting}
                className="flex items-center gap-2 px-4 py-2 bg-[var(--primary)] text-white rounded-lg hover:bg-[var(--primary-dark)] transition disabled:opacity-50 text-sm"
              >
                {isIngesting ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                {isIngesting ? "Fetching..." : "Fetch New Articles"}
              </button>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
