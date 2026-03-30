"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { LogoIcon } from "@/components/ui/Logo";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Login failed"); return; }
      router.push("/");
      router.refresh();
    } catch { setError("Something went wrong"); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Hero */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden" style={{
        background: "linear-gradient(135deg, #2A2420 0%, #3D302A 40%, #D46A4E 100%)"
      }}>
        {/* Newspaper illustration using inline SVG */}
        <div className="absolute inset-0 flex items-center justify-center">
          <svg viewBox="0 0 400 500" className="w-80 opacity-90" xmlns="http://www.w3.org/2000/svg">
            {/* Back paper */}
            <rect x="80" y="60" width="260" height="360" rx="8" fill="#e2e8f0" transform="rotate(6 210 240)" opacity="0.3"/>
            {/* Front newspaper */}
            <rect x="60" y="80" width="260" height="360" rx="8" fill="#f8fafc" transform="rotate(-3 190 260)" opacity="0.9"/>
            {/* Headline bar */}
            <rect x="80" y="100" width="220" height="8" rx="4" fill="#1e40af" transform="rotate(-3 190 104)" opacity="0.8"/>
            {/* Title lines */}
            <rect x="80" y="125" width="200" height="12" rx="3" fill="#334155" transform="rotate(-3 180 131)" opacity="0.7"/>
            <rect x="80" y="145" width="170" height="12" rx="3" fill="#334155" transform="rotate(-3 165 151)" opacity="0.5"/>
            {/* Image placeholder */}
            <rect x="80" y="175" width="220" height="120" rx="6" fill="#cbd5e1" transform="rotate(-3 190 235)" opacity="0.6"/>
            {/* Globe icon in image */}
            <circle cx="185" cy="230" r="25" fill="none" stroke="#64748b" strokeWidth="2" transform="rotate(-3 185 230)" opacity="0.5"/>
            <ellipse cx="185" cy="230" rx="10" ry="25" fill="none" stroke="#64748b" strokeWidth="1.5" transform="rotate(-3 185 230)" opacity="0.4"/>
            <line x1="160" y1="230" x2="210" y2="230" stroke="#64748b" strokeWidth="1.5" transform="rotate(-3 185 230)" opacity="0.4"/>
            {/* Body text lines */}
            <rect x="80" y="310" width="220" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 190 313)" opacity="0.5"/>
            <rect x="80" y="325" width="200" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 180 328)" opacity="0.4"/>
            <rect x="80" y="340" width="220" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 190 343)" opacity="0.5"/>
            <rect x="80" y="355" width="180" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 170 358)" opacity="0.3"/>
            <rect x="80" y="370" width="210" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 185 373)" opacity="0.4"/>
            <rect x="80" y="385" width="190" height="6" rx="3" fill="#94a3b8" transform="rotate(-3 175 388)" opacity="0.3"/>
            {/* WORLD text across image */}
            <text x="135" y="245" fontSize="28" fontWeight="900" fill="#475569" opacity="0.15" transform="rotate(-3 185 240)">WORLD</text>
            {/* BUSINESS text overlay */}
            <text x="105" y="270" fontSize="18" fontWeight="800" fill="#475569" opacity="0.1" transform="rotate(-3 175 265)">BUSINESS</text>
          </svg>
        </div>

        <div className="relative z-10 flex flex-col justify-end p-12 text-white">
          <h1 className="text-5xl font-bold mb-4">Welcome Back.</h1>
          <p className="text-lg text-white/70">
            Your personalized news feed is waiting. Sign in to catch up on what matters most.
          </p>
        </div>
      </div>

      {/* Right Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-[var(--bg-primary)]">
        <div className="w-full max-w-md">
          <Link href="/" className="flex items-center gap-2 mb-8 no-underline">
            <LogoIcon className="w-7 h-7 text-[var(--primary)]" />
            <span className="text-lg font-bold text-[var(--text-primary)]">News<span className="text-[var(--primary)]">Pulse AI</span></span>
          </Link>

          <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-2">Sign In</h2>
          <p className="text-[var(--text-muted)] mb-8">Access your personalized dashboard.</p>

          {error && <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-sm">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-[var(--text-primary)] mb-1.5">Username or Email</label>
              <input type="text" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Enter your email or username" required
                className="w-full px-4 py-3 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-sidebar)]" />
            </div>
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-sm font-medium text-[var(--text-primary)]">Password</label>
                <button type="button" className="text-sm text-[var(--primary)] hover:underline">Forgot password?</button>
              </div>
              <div className="relative">
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter your password" required
                  className="w-full px-4 py-3 border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] bg-[var(--bg-sidebar)]" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-3 bg-[var(--primary)] text-white rounded-xl font-semibold hover:bg-[var(--primary-dark)] transition disabled:opacity-50">
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className="text-center text-sm text-[var(--text-muted)] mt-6">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="text-[var(--primary)] font-medium hover:underline">Create account</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
