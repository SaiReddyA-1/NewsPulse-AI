"use client";

import { useState, useEffect } from "react";
import {
  Shield, Mail, Key, Database, Users, Newspaper, Bell,
  Loader2, Check, AlertCircle, Send, Eye, EyeOff,
  Settings, LogOut, RefreshCw,
} from "lucide-react";
import { LogoIcon } from "@/components/ui/Logo";

interface AdminSettings {
  smtpEmail: string;
  smtpPassword: string;
  smtpConfigured: boolean;
  mongodbUri: string;
  groqApiKey: string;
  groqConfigured: boolean;
  newsApiKey: string;
  newsApiConfigured: boolean;
}

interface AdminStats {
  emailSubs: number;
  totalArticles: number;
  totalUsers: number;
}

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  // Login state
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);

  // Admin state
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [activeTab, setActiveTab] = useState<"overview" | "newsletter" | "email" | "keys">("overview");

  // SMTP form
  const [smtpEmail, setSmtpEmail] = useState("");
  const [smtpPassword, setSmtpPassword] = useState("");
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [smtpLoading, setSmtpLoading] = useState(false);

  // API Keys form
  const [groqKey, setGroqKey] = useState("");
  const [newsApiKey, setNewsApiKey] = useState("");
  const [showGroqKey, setShowGroqKey] = useState(false);
  const [showNewsKey, setShowNewsKey] = useState(false);
  const [keysStatus, setKeysStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [keysLoading, setKeysLoading] = useState(false);

  // Bulk email
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<string | null>(null);

  // Newsletter article picker
  const [recentArticles, setRecentArticles] = useState<{ articleId: string; title: string; sourceName: string; category: string; summary: string | null }[]>([]);
  const [selectedArticles, setSelectedArticles] = useState<Set<string>>(new Set());
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [newsletterStatus, setNewsletterStatus] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/admin/login");
      const data = await res.json();
      if (data.authenticated) {
        setIsAuthenticated(true);
        loadSettings();
      }
    } catch {} finally {
      setIsChecking(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (data.success) {
        setIsAuthenticated(true);
        loadSettings();
      } else {
        setLoginError(data.error || "Invalid credentials");
      }
    } catch {
      setLoginError("Login failed");
    } finally {
      setLoginLoading(false);
    }
  };

  const loadSettings = async () => {
    try {
      const res = await fetch("/api/admin/settings");
      const data = await res.json();
      if (data.settings) {
        setSettings(data.settings);
        setSmtpEmail(data.settings.smtpEmail);
        setGroqKey(data.settings.groqApiKey);
        setNewsApiKey(data.settings.newsApiKey);
      }
      if (data.stats) setStats(data.stats);
    } catch {}
  };

  const handleSaveSmtp = async () => {
    setSmtpLoading(true);
    setSmtpStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_smtp", smtpEmail, smtpPassword }),
      });
      const data = await res.json();
      if (data.success) {
        setSmtpStatus({ type: "success", msg: data.message });
        loadSettings();
      } else {
        setSmtpStatus({ type: "error", msg: data.error });
      }
    } catch {
      setSmtpStatus({ type: "error", msg: "Failed to save" });
    } finally {
      setSmtpLoading(false);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpLoading(true);
    setSmtpStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "test_smtp" }),
      });
      const data = await res.json();
      setSmtpStatus({ type: data.success ? "success" : "error", msg: data.message || data.error });
    } catch {
      setSmtpStatus({ type: "error", msg: "Test failed" });
    } finally {
      setSmtpLoading(false);
    }
  };

  const handleSaveKeys = async () => {
    setKeysLoading(true);
    setKeysStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update_keys", groqApiKey: groqKey, newsApiKey }),
      });
      const data = await res.json();
      if (data.success) {
        setKeysStatus({ type: "success", msg: data.message });
        loadSettings();
      } else {
        setKeysStatus({ type: "error", msg: data.error });
      }
    } catch {
      setKeysStatus({ type: "error", msg: "Failed to save" });
    } finally {
      setKeysLoading(false);
    }
  };

  const loadArticlesForNewsletter = async () => {
    try {
      const res = await fetch("/api/articles?limit=30");
      const data = await res.json();
      setRecentArticles((data.articles || []).map((a: { articleId: string; title: string; sourceName: string; category: string; summary: string | null }) => ({
        articleId: a.articleId, title: a.title, sourceName: a.sourceName, category: a.category, summary: a.summary,
      })));
    } catch {}
  };

  const toggleArticle = (id: string) => {
    setSelectedArticles((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSendNewsletter = async () => {
    if (selectedArticles.size === 0) return;
    setNewsletterLoading(true);
    setNewsletterStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_newsletter", articleIds: [...selectedArticles] }),
      });
      const data = await res.json();
      setNewsletterStatus(data.message || data.error);
    } catch {
      setNewsletterStatus("Failed to send");
    } finally {
      setNewsletterLoading(false);
    }
  };

  const handleBulkEmail = async () => {
    setBulkLoading(true);
    setBulkStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "send_bulk_email", frequency: "daily" }),
      });
      const data = await res.json();
      setBulkStatus(data.message || data.error);
    } catch {
      setBulkStatus("Failed to send");
    } finally {
      setBulkLoading(false);
    }
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  // Login screen
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-[var(--bg-primary)] flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-[var(--primary)] rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-[var(--text-primary)]">Admin Panel</h1>
            <p className="text-sm text-[var(--text-muted)] mt-1">NewsPulse AI Administration</p>
          </div>

          <form onSubmit={handleLogin} className="card p-6 space-y-4">
            <div>
              <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                placeholder="admin"
                autoFocus
              />
            </div>
            <div>
              <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                placeholder="••••••••"
              />
            </div>
            {loginError && (
              <p className="text-sm text-[var(--danger)] flex items-center gap-1">
                <AlertCircle className="w-4 h-4" /> {loginError}
              </p>
            )}
            <button
              type="submit"
              disabled={loginLoading || !username || !password}
              className="w-full py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-dark)] transition disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loginLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Shield className="w-4 h-4" />}
              Sign In
            </button>
          </form>

          <p className="text-center text-xs text-[var(--text-muted)] mt-4">
            <a href="/" className="text-[var(--primary)] hover:underline">Back to NewsPulse AI</a>
          </p>
        </div>
      </div>
    );
  }

  // Admin dashboard
  return (
    <div className="min-h-screen bg-[var(--bg-primary)]">
      {/* Admin Header */}
      <header className="bg-[var(--bg-card)] border-b border-[var(--border)] px-6 py-3">
        <div className="flex items-center justify-between max-w-6xl mx-auto">
          <div className="flex items-center gap-3">
            <LogoIcon className="w-7 h-7 text-[var(--primary)]" />
            <span className="text-lg font-bold text-[var(--text-primary)]">
              News<span className="text-[var(--primary)]">Pulse AI</span>
            </span>
            <span className="text-xs px-2 py-1 bg-[var(--primary)] text-white rounded-full font-medium">ADMIN</span>
          </div>
          <div className="flex items-center gap-3">
            <a href="/" className="text-sm text-[var(--text-muted)] hover:text-[var(--text-primary)] transition">View Site</a>
            <button
              onClick={() => { document.cookie = "admin_session=; max-age=0; path=/"; setIsAuthenticated(false); }}
              className="flex items-center gap-1 text-sm text-[var(--text-muted)] hover:text-[var(--danger)] transition"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-4 gap-4 mb-6">
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]"><Newspaper className="w-5 h-5 text-[var(--primary)]" /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)] uppercase">Articles</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">{stats?.totalArticles || 0}</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]"><Users className="w-5 h-5 text-green-500" /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)] uppercase">Users</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">{stats?.totalUsers || 0}</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]"><Bell className="w-5 h-5 text-purple-500" /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)] uppercase">Email Subs</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">{stats?.emailSubs || 0}</p>
            </div>
          </div>
          <div className="card p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[var(--bg-sidebar)]"><Mail className="w-5 h-5 text-amber-500" /></div>
            <div>
              <p className="text-xs text-[var(--text-muted)] uppercase">SMTP</p>
              <p className="text-lg font-bold text-[var(--text-primary)]">{settings?.smtpConfigured ? "Connected" : "Not Set"}</p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 bg-[var(--bg-sidebar)] p-1 rounded-lg w-fit">
          {(["overview", "newsletter", "email", "keys"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab); if (tab === "newsletter" && recentArticles.length === 0) loadArticlesForNewsletter(); }}
              className={`px-4 py-2 rounded-md text-sm font-medium transition ${
                activeTab === tab
                  ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {tab === "overview" ? "Overview" : tab === "newsletter" ? "Send Newsletter" : tab === "email" ? "Email Setup" : "API Keys"}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5 text-[var(--primary)]" />
                System Status
              </h2>
              <div className="space-y-3">
                <StatusRow label="MongoDB" status={true} detail={settings?.mongodbUri || "Connected"} />
                <StatusRow label="Groq AI (LLM)" status={settings?.groqConfigured || false} detail={settings?.groqConfigured ? "API key configured" : "Not configured"} />
                <StatusRow label="NewsAPI" status={settings?.newsApiConfigured || false} detail={settings?.newsApiConfigured ? "API key configured" : "Not configured"} />
                <StatusRow label="Email (SMTP)" status={settings?.smtpConfigured || false} detail={settings?.smtpConfigured ? settings?.smtpEmail || "Configured" : "Not configured"} />
              </div>
            </div>

            {/* Bulk Email */}
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                <Send className="w-5 h-5 text-[var(--primary)]" />
                Send Newsletter
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mb-4">
                Send a news summary to all {stats?.emailSubs || 0} active subscribers.
              </p>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleBulkEmail}
                  disabled={bulkLoading || !settings?.smtpConfigured || (stats?.emailSubs || 0) === 0}
                  className="flex items-center gap-2 px-4 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-dark)] transition disabled:opacity-50"
                >
                  {bulkLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send to All Subscribers
                </button>
                <button
                  onClick={loadSettings}
                  className="p-2.5 rounded-lg border border-[var(--border)] hover:bg-[var(--bg-sidebar)] transition"
                  title="Refresh stats"
                >
                  <RefreshCw className="w-4 h-4 text-[var(--text-muted)]" />
                </button>
              </div>
              {bulkStatus && (
                <p className="text-sm mt-3 text-[var(--primary)] bg-[var(--bg-sidebar)] px-3 py-2 rounded-lg">{bulkStatus}</p>
              )}
            </div>
          </div>
        )}

        {activeTab === "email" && (
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <Mail className="w-5 h-5 text-[var(--primary)]" />
              Gmail SMTP Configuration
            </h2>
            <p className="text-sm text-[var(--text-muted)] mb-6">
              Connect a Gmail account to send news digests to subscribers. You need a{" "}
              <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] underline">
                Gmail App Password
              </a> (not your regular Gmail password).
            </p>

            <div className="space-y-4 max-w-lg">
              <div>
                <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">Gmail Address</label>
                <input
                  type="email"
                  value={smtpEmail}
                  onChange={(e) => setSmtpEmail(e.target.value)}
                  placeholder="your.email@gmail.com"
                  className="w-full px-4 py-2.5 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">App Password</label>
                <div className="relative">
                  <input
                    type={showSmtpPass ? "text" : "password"}
                    value={smtpPassword}
                    onChange={(e) => setSmtpPassword(e.target.value)}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="w-full px-4 py-2.5 pr-10 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSmtpPass(!showSmtpPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                  >
                    {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={handleSaveSmtp}
                  disabled={smtpLoading || !smtpEmail || !smtpPassword}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-dark)] transition disabled:opacity-50"
                >
                  {smtpLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                  Save
                </button>
                <button
                  onClick={handleTestSmtp}
                  disabled={smtpLoading}
                  className="flex items-center gap-2 px-5 py-2.5 border border-[var(--border)] text-[var(--text-primary)] rounded-lg font-medium hover:bg-[var(--bg-sidebar)] transition disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                  Send Test Email
                </button>
              </div>

              {smtpStatus && (
                <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${
                  smtpStatus.type === "success" ? "bg-[var(--bg-sidebar)] text-green-700" : "bg-red-50 text-red-700"
                }`}>
                  {smtpStatus.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {smtpStatus.msg}
                </div>
              )}
            </div>

            {/* How-to guide */}
            <div className="mt-8 p-4 bg-[var(--bg-sidebar)] rounded-lg">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-2">How to get a Gmail App Password:</h3>
              <ol className="text-sm text-[var(--text-secondary)] space-y-1 list-decimal list-inside">
                <li>Go to <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] underline">Google Account Security</a></li>
                <li>Enable 2-Step Verification (if not already enabled)</li>
                <li>Go to <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)] underline">App Passwords</a></li>
                <li>Select &quot;Other&quot; and name it &quot;NewsPulse AI&quot;</li>
                <li>Copy the 16-character password and paste it above</li>
              </ol>
            </div>
          </div>
        )}

        {activeTab === "newsletter" && (
          <div className="space-y-4">
            <div className="card p-6">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-2">
                <Send className="w-5 h-5 text-[var(--primary)]" />
                Pick Articles to Send
              </h2>
              <p className="text-sm text-[var(--text-muted)] mb-4">
                Select articles to include in the newsletter. It will be sent to all {stats?.emailSubs || 0} subscribers.
              </p>

              {/* Select all / count */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => {
                      if (selectedArticles.size === recentArticles.length)
                        setSelectedArticles(new Set());
                      else
                        setSelectedArticles(new Set(recentArticles.map((a) => a.articleId)));
                    }}
                    className="text-xs text-[var(--primary)] font-medium hover:underline"
                  >
                    {selectedArticles.size === recentArticles.length ? "Deselect All" : "Select All"}
                  </button>
                  <span className="text-xs text-[var(--text-muted)]">
                    {selectedArticles.size} selected
                  </span>
                </div>
                <button
                  onClick={loadArticlesForNewsletter}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" /> Refresh
                </button>
              </div>

              {/* Article list */}
              <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
                {recentArticles.length === 0 ? (
                  <p className="text-sm text-[var(--text-muted)] py-8 text-center">Loading articles...</p>
                ) : (
                  recentArticles.map((a) => (
                    <label
                      key={a.articleId}
                      className={`flex items-start gap-3 p-3 rounded-lg cursor-pointer transition border ${
                        selectedArticles.has(a.articleId)
                          ? "border-[var(--primary)] bg-[var(--bg-sidebar)]"
                          : "border-transparent hover:bg-[var(--bg-sidebar)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={selectedArticles.has(a.articleId)}
                        onChange={() => toggleArticle(a.articleId)}
                        className="mt-0.5 accent-[var(--primary)]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] line-clamp-1">{a.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--bg-sidebar)] text-[var(--text-muted)] font-medium">{a.category}</span>
                          <span className="text-xs text-[var(--text-muted)]">{a.sourceName}</span>
                        </div>
                      </div>
                    </label>
                  ))
                )}
              </div>

              {/* Send button */}
              <div className="flex items-center gap-3 mt-4 pt-4 border-t border-[var(--border)]">
                <button
                  onClick={handleSendNewsletter}
                  disabled={newsletterLoading || selectedArticles.size === 0 || !settings?.smtpConfigured}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-dark)] transition disabled:opacity-50"
                >
                  {newsletterLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Send {selectedArticles.size} Article{selectedArticles.size !== 1 ? "s" : ""} to {stats?.emailSubs || 0} Subscribers
                </button>
              </div>

              {newsletterStatus && (
                <p className="text-sm mt-3 text-[var(--primary)] bg-[var(--bg-sidebar)] px-3 py-2 rounded-lg">{newsletterStatus}</p>
              )}
            </div>
          </div>
        )}

        {activeTab === "keys" && (
          <div className="card p-6">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-2 flex items-center gap-2">
              <Key className="w-5 h-5 text-[var(--primary)]" />
              API Keys
            </h2>
            <p className="text-sm text-[var(--text-muted)] mb-6">
              Manage API keys for AI and news services. Changes apply immediately at runtime.
            </p>

            <div className="space-y-4 max-w-lg">
              <div>
                <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">
                  Groq API Key <span className="text-xs text-[var(--text-muted)]">(for AI/LLM)</span>
                </label>
                <div className="relative">
                  <input
                    type={showGroqKey ? "text" : "password"}
                    value={groqKey}
                    onChange={(e) => setGroqKey(e.target.value)}
                    placeholder="gsk_..."
                    className="w-full px-4 py-2.5 pr-10 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                  />
                  <button type="button" onClick={() => setShowGroqKey(!showGroqKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                    {showGroqKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Get one at <a href="https://console.groq.com/keys" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)]">console.groq.com/keys</a>
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-[var(--text-secondary)] block mb-1">
                  NewsAPI Key <span className="text-xs text-[var(--text-muted)]">(for news fetching)</span>
                </label>
                <div className="relative">
                  <input
                    type={showNewsKey ? "text" : "password"}
                    value={newsApiKey}
                    onChange={(e) => setNewsApiKey(e.target.value)}
                    placeholder="your_api_key..."
                    className="w-full px-4 py-2.5 pr-10 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                  />
                  <button type="button" onClick={() => setShowNewsKey(!showNewsKey)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                    {showNewsKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Get one at <a href="https://newsapi.org/register" target="_blank" rel="noopener noreferrer" className="text-[var(--primary)]">newsapi.org/register</a>
                </p>
              </div>

              <button
                onClick={handleSaveKeys}
                disabled={keysLoading}
                className="flex items-center gap-2 px-5 py-2.5 bg-[var(--primary)] text-white rounded-lg font-medium hover:bg-[var(--primary-dark)] transition disabled:opacity-50 mt-2"
              >
                {keysLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                Save Keys
              </button>

              {keysStatus && (
                <div className={`flex items-center gap-2 text-sm px-3 py-2 rounded-lg ${
                  keysStatus.type === "success" ? "bg-[var(--bg-sidebar)] text-green-700" : "bg-red-50 text-red-700"
                }`}>
                  {keysStatus.type === "success" ? <Check className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  {keysStatus.msg}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusRow({ label, status, detail }: { label: string; status: boolean; detail: string }) {
  return (
    <div className="flex items-center justify-between py-3 border-b border-[var(--border)] last:border-0">
      <div className="flex items-center gap-3">
        <div className={`w-2.5 h-2.5 rounded-full ${status ? "bg-[var(--bg-sidebar)]0" : "bg-red-400"}`} />
        <span className="text-sm font-medium text-[var(--text-primary)]">{label}</span>
      </div>
      <span className="text-sm text-[var(--text-muted)] truncate max-w-[300px]">{detail}</span>
    </div>
  );
}
