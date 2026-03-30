"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  voiceLang: string; // BCP47 tag for SpeechSynthesis
}

export const LANGUAGES: Language[] = [
  { code: "en", name: "English", nativeName: "English", voiceLang: "en-US" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", voiceLang: "hi-IN" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", voiceLang: "te-IN" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", voiceLang: "ta-IN" },
  { code: "es", name: "Spanish", nativeName: "Español", voiceLang: "es-ES" },
  { code: "fr", name: "French", nativeName: "Français", voiceLang: "fr-FR" },
  { code: "de", name: "German", nativeName: "Deutsch", voiceLang: "de-DE" },
  { code: "ja", name: "Japanese", nativeName: "日本語", voiceLang: "ja-JP" },
  { code: "zh", name: "Chinese", nativeName: "中文", voiceLang: "zh-CN" },
  { code: "ar", name: "Arabic", nativeName: "العربية", voiceLang: "ar-SA" },
];

interface LanguageContextType {
  language: Language;
  setLanguageCode: (code: string) => void;
  translate: (text: string) => Promise<string>;
  translateBatch: (texts: string[]) => Promise<string[]>;
  isTranslating: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  language: LANGUAGES[0],
  setLanguageCode: () => {},
  translate: async (t) => t,
  translateBatch: async (t) => t,
  isTranslating: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<Language>(LANGUAGES[0]);
  const [isTranslating, setIsTranslating] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("newspulse-language");
    if (stored) {
      const found = LANGUAGES.find((l) => l.code === stored);
      if (found) setLanguage(found);
    }
  }, []);

  const setLanguageCode = useCallback((code: string) => {
    const found = LANGUAGES.find((l) => l.code === code);
    if (found) {
      setLanguage(found);
      localStorage.setItem("newspulse-language", code);
    }
  }, []);

  const translate = useCallback(async (text: string): Promise<string> => {
    if (language.code === "en" || !text) return text;
    setIsTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, targetLang: language.code }),
      });
      const data = await res.json();
      return data.translated || text;
    } catch {
      return text;
    } finally {
      setIsTranslating(false);
    }
  }, [language.code]);

  const translateBatch = useCallback(async (texts: string[]): Promise<string[]> => {
    if (language.code === "en" || texts.length === 0) return texts;
    setIsTranslating(true);
    try {
      const res = await fetch("/api/translate", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texts, targetLang: language.code }),
      });
      const data = await res.json();
      return data.translations || texts;
    } catch {
      return texts;
    } finally {
      setIsTranslating(false);
    }
  }, [language.code]);

  return (
    <LanguageContext.Provider value={{ language, setLanguageCode, translate, translateBatch, isTranslating }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
