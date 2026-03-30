"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { LogoIcon } from "@/components/ui/Logo";
import type { NewsCategory } from "@/lib/config";

const CATEGORIES: NewsCategory[] = ["Politics", "Sports", "Technology", "Business", "Health", "World"];

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [preferences, setPreferences] = useState<NewsCategory[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const togglePreference = (cat: NewsCategory) => {
    setPreferences((prev) => prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, username, password, preferences }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Registration failed"); return; }
      router.push("/");
      router.refresh();
    } catch { setError("Something went wrong"); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Hero */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden" style={{
        background: "linear-gradient(135deg, #2A2420 0%, #4A3830 40%, #D46A4E 100%)"
      }}>
        {/* Typewriter / News illustration */}
        <div className="absolute inset-0 flex items-center justify-center">
          <svg viewBox="0 0 400 500" className="w-80 opacity-90" xmlns="http://www.w3.org/2000/svg">
            {/* Stacked papers */}
            <rect x="100" y="100" width="200" height="280" rx="6" fill="#e2e8f0" transform="rotate(8 200 240)" opacity="0.2"/>
            <rect x="90" y="90" width="200" height="280" rx="6" fill="#e2e8f0" transform="rotate(-5 190 230)" opacity="0.25"/>
            {/* Main screen/tablet */}
            <rect x="70" y="70" width="240" height="340" rx="16" fill="#1e293b" opacity="0.9"/>
            <rect x="80" y="80" width="220" height="310" rx="10" fill="#0f172a" opacity="0.95"/>
            {/* Screen header */}
            <rect x="95" y="95" width="80" height="6" rx="3" fill="#3b82f6" opacity="0.9"/>
            <circle cx="275" cy="98" r="5" fill="#22c55e" opacity="0.6"/>
            {/* News card 1 */}
            <rect x="95" y="115" width="190" height="70" rx="6" fill="#1e293b"/>
            <rect x="105" y="125" width="80" height="50" rx="4" fill="#334155"/>
            <rect x="195" y="128" width="80" height="8" rx="2" fill="#94a3b8" opacity="0.7"/>
            <rect x="195" y="142" width="70" height="6" rx="2" fill="#64748b" opacity="0.5"/>
            <rect x="195" y="154" width="60" height="6" rx="2" fill="#64748b" opacity="0.4"/>
            <rect x="195" y="168" width="30" height="4" rx="2" fill="#3b82f6" opacity="0.6"/>
            {/* News card 2 */}
            <rect x="95" y="195" width="190" height="70" rx="6" fill="#1e293b"/>
            <rect x="105" y="205" width="80" height="50" rx="4" fill="#334155"/>
            <rect x="195" y="208" width="75" height="8" rx="2" fill="#94a3b8" opacity="0.7"/>
            <rect x="195" y="222" width="65" height="6" rx="2" fill="#64748b" opacity="0.5"/>
            <rect x="195" y="234" width="55" height="6" rx="2" fill="#64748b" opacity="0.4"/>
            <rect x="195" y="248" width="35" height="4" rx="2" fill="#22c55e" opacity="0.6"/>
            {/* News card 3 */}
            <rect x="95" y="275" width="190" height="70" rx="6" fill="#1e293b"/>
            <rect x="105" y="285" width="80" height="50" rx="4" fill="#334155"/>
            <rect x="195" y="288" width="85" height="8" rx="2" fill="#94a3b8" opacity="0.7"/>
            <rect x="195" y="302" width="60" height="6" rx="2" fill="#64748b" opacity="0.5"/>
            <rect x="195" y="314" width="70" height="6" rx="2" fill="#64748b" opacity="0.4"/>
            <rect x="195" y="328" width="40" height="4" rx="2" fill="#f59e0b" opacity="0.6"/>
            {/* Bottom nav dots */}
            <circle cx="175" cy="370" r="4" fill="#3b82f6" opacity="0.8"/>
            <circle cx="195" cy="370" r="4" fill="#475569" opacity="0.4"/>
            <circle cx="215" cy="370" r="4" fill="#475569" opacity="0.4"/>
            {/* AI sparkle */}
            <text x="245" y="400" fontSize="32" fill="#a78bfa" opacity="0.5">&#x2728;</text>
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-end p-12 text-white">
          <h1 className="text-4xl font-bold mb-4">Curated for You.<br/>Powered by AI.</h1>
          <p className="text-lg text-white/70">Create an account to unlock your personalized dashboard and real-time alerts.</p>
        </div>
      </div>

      {/* Right Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[var(--bg-primary)]">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-8 no-underline">
            <LogoIcon className="w-7 h-7 text-[var(--primary)]" />
            <span className="text-lg font-bold text-[var(--text-primary)]">News<span className="text-[var(--primary)]">Pulse AI</span></span>
          </Link>

          <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Create Account</h2>
          <p className="text-[var(--text-muted)] mb-6">Join thousands of others staying ahead of the curve.</p>

          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" required
                className="w-full px-4 py-3 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-sidebar)]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Username</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Choose a username" required
                className="w-full px-4 py-3 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-sidebar)]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Password</label>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Create a password" required minLength={6}
                  className="w-full px-4 py-3 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-sidebar)]" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-2">Select Interests</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => (
                  <button key={cat} type="button" onClick={() => togglePreference(cat)}
                    className={`px-4 py-2 rounded-full text-sm font-medium border transition ${
                      preferences.includes(cat)
                        ? "bg-[var(--primary)] text-white border-[var(--primary)]"
                        : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border)] hover:border-[var(--primary)]"
                    }`}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-[var(--primary)] text-white rounded-xl font-semibold hover:bg-[var(--primary-dark)] transition disabled:opacity-50">
              {loading ? "Creating account..." : "Create Account"}
            </button>
          </form>

          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            Already have an account?{" "}
            <Link href="/login" className="text-[var(--primary)] font-medium hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
