"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/ui/Navbar";
import Sidebar from "@/components/ui/Sidebar";
import {
  Save,
  Landmark,
  Trophy,
  Cpu,
  Briefcase,
  Heart,
  Globe,
  Check,
  Pencil,
  Mail,
  Lock,
  Camera,
  Trash2,
  Loader2,
} from "lucide-react";
import type { NewsCategory } from "@/lib/config";

function resizeImage(file: File, maxSize: number): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let w = img.width;
        let h = img.height;
        if (w > h) { if (w > maxSize) { h = (h * maxSize) / w; w = maxSize; } }
        else { if (h > maxSize) { w = (w * maxSize) / h; h = maxSize; } }
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

const CATEGORY_CONFIG: {
  name: NewsCategory;
  icon: React.ElementType;
  color: string;
  bg: string;
}[] = [
  { name: "Politics", icon: Landmark, color: "#5B3E8A", bg: "#E8E0F0" },
  { name: "Sports", icon: Trophy, color: "#2D6E3F", bg: "#DFF0E3" },
  { name: "Technology", icon: Cpu, color: "#B85A3E", bg: "#FAE5DC" },
  { name: "Business", icon: Briefcase, color: "#8A6420", bg: "#FDF0E0" },
  { name: "Health", icon: Heart, color: "#8A2050", bg: "#FCDEE8" },
  { name: "World", icon: Globe, color: "#1A6080", bg: "#DCEEF5" },
];

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<{
    username: string;
    name: string | null;
    email: string;
    preferences: NewsCategory[];
    avatar?: string | null;
  } | null>(null);
  const [preferences, setPreferences] = useState<NewsCategory[]>([]);
  const [editingName, setEditingName] = useState(false);
  const [newName, setNewName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [nameStatus, setNameStatus] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((data) => {
        if (data.user) {
          setUser(data.user);
          setPreferences(data.user.preferences || []);
          setNewName(data.user.name || data.user.username);
        } else {
          router.push("/login");
        }
      });
  }, [router]);

  const togglePreference = (cat: NewsCategory) => {
    setPreferences((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setSaved(false);
  };

  const savePreferences = async () => {
    setSaving(true);
    await fetch("/api/auth/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preferences }),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const saveDisplayName = async () => {
    const trimmed = newName.trim();
    const current = user?.name || user?.username;
    if (!trimmed || trimmed === current) {
      setEditingName(false);
      return;
    }
    setNameStatus(null);
    try {
      const res = await fetch("/api/auth/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (res.ok) {
        setUser((prev) => prev ? { ...prev, name: trimmed } : prev);
        setEditingName(false);
        setNameStatus("Name updated!");
        setTimeout(() => setNameStatus(null), 2000);
      } else {
        setNameStatus(data.error || "Failed to update");
      }
    } catch {
      setNameStatus("Failed to update");
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setNameStatus("Please select an image file");
      return;
    }

    if (file.size > 500000) {
      setNameStatus("Image too large. Max 500KB. Try a smaller image.");
      return;
    }

    setAvatarUploading(true);
    try {
      // Resize image to max 200x200 for storage efficiency
      const dataUrl = await resizeImage(file, 200);

      const res = await fetch("/api/auth/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: dataUrl }),
      });

      if (res.ok) {
        setUser((prev) => prev ? { ...prev, avatar: dataUrl } : prev);
        setNameStatus("Profile picture updated!");
        setTimeout(() => setNameStatus(null), 2000);
      }
    } catch {
      setNameStatus("Failed to upload");
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    setAvatarUploading(true);
    try {
      const res = await fetch("/api/auth/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatar: null }),
      });
      if (res.ok) {
        setUser((prev) => prev ? { ...prev, avatar: null } : prev);
        setNameStatus("Profile picture removed");
        setTimeout(() => setNameStatus(null), 2000);
      }
    } catch {
      setNameStatus("Failed to remove");
    } finally {
      setAvatarUploading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Navbar />
      <div className="flex max-w-[1440px] mx-auto px-6 py-6 gap-6 flex-1 min-h-0 w-full">
        <Sidebar activeCategory={null} onCategoryChange={() => router.push("/")} />

        <main className="flex-1 max-w-3xl overflow-y-auto" style={{ scrollbarWidth: "thin" }}>
          {/* Profile Header */}
          <div className="card overflow-hidden mb-6">
            <div className="h-32 bg-gradient-to-r from-[var(--primary)] to-[var(--primary-dark)]" />
            <div className="px-6 pb-6 -mt-12">
              <div className="relative w-24 h-24 mb-4 group/avatar">
                {user.avatar ? (
                  <img src={user.avatar} alt={user.username} className="w-24 h-24 rounded-2xl object-cover shadow-lg border-4 border-[var(--bg-card)]" />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-[var(--bg-card)] shadow-lg flex items-center justify-center border-4 border-[var(--bg-card)]">
                    <span className="text-3xl font-bold text-[var(--primary)]">{(user.name || user.username).charAt(0).toUpperCase()}</span>
                  </div>
                )}
                {/* Upload overlay */}
                <div className="absolute inset-0 rounded-2xl bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition flex items-center justify-center gap-1">
                  {avatarUploading ? (
                    <Loader2 className="w-5 h-5 text-white animate-spin" />
                  ) : (
                    <>
                      <button onClick={() => fileInputRef.current?.click()} className="p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition" title="Upload photo">
                        <Camera className="w-4 h-4 text-white" />
                      </button>
                      {user.avatar && (
                        <button onClick={removeAvatar} className="p-1.5 rounded-full bg-white/20 hover:bg-red-500/50 transition" title="Remove photo">
                          <Trash2 className="w-4 h-4 text-white" />
                        </button>
                      )}
                    </>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
              </div>

              {/* Editable display name */}
              <div className="flex items-center gap-2 mb-1">
                {editingName ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveDisplayName(); if (e.key === "Escape") setEditingName(false); }}
                      className="text-2xl font-bold bg-[var(--bg-sidebar)] border border-[var(--border)] rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--primary)] text-[var(--text-primary)]"
                      autoFocus
                    />
                    <button onClick={saveDisplayName} className="p-1.5 rounded-lg bg-[var(--primary)] text-white hover:bg-[var(--primary-dark)] transition">
                      <Check className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                      {user.name || user.username}
                    </h1>
                    <button onClick={() => setEditingName(true)} className="p-1 rounded-lg hover:bg-[var(--bg-sidebar)] transition" title="Edit display name">
                      <Pencil className="w-4 h-4 text-[var(--text-muted)]" />
                    </button>
                  </>
                )}
              </div>
              {nameStatus && <p className="text-sm text-[var(--primary)] mb-1">{nameStatus}</p>}

              {/* Username + Email (non-editable) */}
              <div className="flex items-center gap-3 text-[var(--text-muted)] flex-wrap">
                <span className="text-sm font-mono">@{user.username}</span>
                <span className="text-[var(--border)]">·</span>
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5" />
                  <span className="text-sm">{user.email}</span>
                  <Lock className="w-3 h-3 ml-1" />
                </div>
              </div>
            </div>
          </div>

          {/* Preferences */}
          <div className="card p-6">
            <h2 className="text-lg font-bold mb-1 flex items-center gap-2 text-[var(--text-primary)]">
              Personalize Your Feed
            </h2>
            <p className="text-sm text-[var(--text-muted)] mb-6">
              Select the topics you&apos;re interested in. We&apos;ll curate
              your home feed based on these preferences.
            </p>

            <div className="grid grid-cols-3 gap-3 mb-6">
              {CATEGORY_CONFIG.map((cat) => {
                const Icon = cat.icon;
                const selected = preferences.includes(cat.name);
                return (
                  <button
                    key={cat.name}
                    onClick={() => togglePreference(cat.name)}
                    className={`flex items-center gap-3 p-4 rounded-xl border-2 transition ${
                      selected
                        ? "border-[var(--primary)] bg-[var(--bg-sidebar)]"
                        : "border-[var(--border)] hover:border-[var(--primary-light)]"
                    }`}
                  >
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: cat.bg }}
                    >
                      <Icon className="w-5 h-5" style={{ color: cat.color }} />
                    </div>
                    <span className="font-medium text-sm text-[var(--text-primary)]">{cat.name}</span>
                    {selected && (
                      <Check className="w-4 h-4 text-[var(--primary)] ml-auto" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={savePreferences}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-[var(--primary)] text-white rounded-xl font-semibold hover:bg-[var(--primary-dark)] transition disabled:opacity-50 ml-auto"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : saved ? "Saved!" : "Save Preferences"}
            </button>
          </div>
        </main>
      </div>
    </div>
  );
}
