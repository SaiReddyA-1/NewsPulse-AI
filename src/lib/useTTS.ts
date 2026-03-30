"use client";

import { useState, useRef, useEffect, useCallback } from "react";

export type TTSState = "idle" | "loading" | "playing" | "paused";

// Session-level cache: key → blob URL (persists until page close)
const audioCache = new Map<string, string>();

function getCacheKey(text: string, lang: string): string {
  // lang + length + first 120 chars is a good unique key
  return `${lang}:${text.length}:${text.substring(0, 120)}`;
}

function getBestVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined") return null;
  const voices = window.speechSynthesis.getVoices();
  const prefix = lang.split("-")[0];
  // Prefer Google/Microsoft voices — they sound much better
  return (
    voices.find((v) => v.lang === lang && (v.name.includes("Google") || v.name.includes("Microsoft"))) ||
    voices.find((v) => v.lang.startsWith(prefix) && (v.name.includes("Google") || v.name.includes("Microsoft"))) ||
    voices.find((v) => v.lang.startsWith(prefix)) ||
    null
  );
}

function speakWithBrowser(text: string, lang: string, onEnd: () => void) {
  if (typeof window === "undefined" || !window.speechSynthesis) { onEnd(); return; }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text.substring(0, 2000));
  utterance.lang = lang;
  utterance.rate = 0.92;
  const voice = getBestVoice(lang);
  if (voice) utterance.voice = voice;
  utterance.onend = onEnd;
  utterance.onerror = onEnd;
  window.speechSynthesis.speak(utterance);
}

export function useTTS() {
  const [state, setState] = useState<TTSState>("idle");
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Track whether the current audio URL is cached (don't revoke cached URLs)
  const isCachedRef = useRef(false);
  const currentBlobUrlRef = useRef<string | null>(null);

  const cleanupAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    // Only revoke if NOT cached (cached URLs stay alive for session reuse)
    if (currentBlobUrlRef.current && !isCachedRef.current) {
      URL.revokeObjectURL(currentBlobUrlRef.current);
    }
    currentBlobUrlRef.current = null;
    isCachedRef.current = false;
  }, []);

  const stop = useCallback(() => {
    cleanupAudio();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setState("idle");
  }, [cleanupAudio]);

  const togglePause = useCallback(() => {
    // HTML5 Audio (Deepgram)
    if (audioRef.current) {
      if (audioRef.current.paused) {
        audioRef.current.play();
        setState("playing");
      } else {
        audioRef.current.pause();
        setState("paused");
      }
      return;
    }
    // Web Speech API fallback
    if (typeof window !== "undefined" && window.speechSynthesis) {
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
        setState("playing");
      } else {
        window.speechSynthesis.pause();
        setState("paused");
      }
    }
  }, []);

  const play = useCallback(
    async (text: string, lang = "en-US") => {
      stop();
      setState("loading");

      // ── All languages: Google Cloud TTS with session cache ──
      const cacheKey = getCacheKey(text, lang);

      if (audioCache.has(cacheKey)) {
        // Cache hit — play instantly, zero network calls
        const url = audioCache.get(cacheKey)!;
        currentBlobUrlRef.current = url;
        isCachedRef.current = true;
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setState("idle");
        audio.onerror = () => setState("idle");
        await audio.play();
        setState("playing");
        return;
      }

      // Cache miss — fetch from Google Cloud TTS
      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: text.substring(0, 3000), lang }),
        });

        if (!res.ok) throw new Error(`TTS ${res.status}`);

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        audioCache.set(cacheKey, url); // Cache for session reuse
        currentBlobUrlRef.current = url;
        isCachedRef.current = true;

        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => setState("idle");
        audio.onerror = () => setState("idle");
        await audio.play();
        setState("playing");
      } catch (err) {
        console.error("[TTS] Google TTS failed, falling back to browser TTS:", err);
        setState("playing");
        speakWithBrowser(text, lang, () => setState("idle"));
      }
    },
    [stop]
  );

  useEffect(() => () => cleanupAudio(), [cleanupAudio]);

  return {
    state,
    play,
    stop,
    togglePause,
    isIdle: state === "idle",
    isLoading: state === "loading",
    isPlaying: state === "playing",
    isPaused: state === "paused",
    isActive: state !== "idle",
  };
}
