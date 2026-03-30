import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

let groqClient: Groq | null = null;
function getGroq(): Groq {
  if (groqClient) return groqClient;
  groqClient = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return groqClient;
}

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English", hi: "Hindi", te: "Telugu", ta: "Tamil",
  es: "Spanish", fr: "French", de: "German",
  ja: "Japanese", zh: "Chinese", ar: "Arabic",
  ko: "Korean", pt: "Portuguese", ru: "Russian",
};

// Simple in-memory cache to avoid re-translating the same text
const cache = new Map<string, string>();
const MAX_CACHE = 500;

export async function POST(request: NextRequest) {
  try {
    const { text, targetLang, sourceLang = "en" } = await request.json();

    if (!text || !targetLang) {
      return NextResponse.json({ error: "text and targetLang required" }, { status: 400 });
    }

    // No translation needed if same language
    if (targetLang === sourceLang) {
      return NextResponse.json({ translated: text });
    }

    // Check cache
    const cacheKey = `${targetLang}:${text.substring(0, 100)}`;
    if (cache.has(cacheKey)) {
      return NextResponse.json({ translated: cache.get(cacheKey), cached: true });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "Groq API key not configured" }, { status: 500 });
    }

    const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
    const groq = getGroq();

    const response = await groq.chat.completions.create({
      model: "llama-3.1-8b-instant", // Fast model for translation
      messages: [
        {
          role: "system",
          content: `You are a professional translator. Translate the given text to ${targetName}.
Rules:
- Translate naturally, not word-by-word
- Preserve the meaning and tone
- Keep proper nouns (names, places, organizations) in their original form
- Output ONLY the translated text, nothing else
- Do not add quotes or explanations`,
        },
        { role: "user", content: text },
      ],
      temperature: 0.2,
      max_tokens: Math.min(text.length * 3, 2000),
    });

    const translated = response.choices[0]?.message?.content?.trim() || text;

    // Cache the result
    if (cache.size >= MAX_CACHE) {
      const firstKey = cache.keys().next().value;
      if (firstKey) cache.delete(firstKey);
    }
    cache.set(cacheKey, translated);

    return NextResponse.json({ translated });
  } catch (error) {
    console.error("[Translate] Error:", error);
    return NextResponse.json({ error: "Translation failed" }, { status: 500 });
  }
}

// Batch translate multiple texts at once (saves API calls)
export async function PUT(request: NextRequest) {
  try {
    const { texts, targetLang } = await request.json() as { texts: string[]; targetLang: string };

    if (!texts || !targetLang || !Array.isArray(texts)) {
      return NextResponse.json({ error: "texts array and targetLang required" }, { status: 400 });
    }

    if (targetLang === "en") {
      return NextResponse.json({ translations: texts });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json({ error: "Groq API key not configured" }, { status: 500 });
    }

    const targetName = LANGUAGE_NAMES[targetLang] || targetLang;
    const groq = getGroq();

    // Check cache for each text
    const results: (string | null)[] = texts.map((t) => {
      const key = `${targetLang}:${t.substring(0, 100)}`;
      return cache.get(key) || null;
    });

    const uncachedIndices = results.map((r, i) => r === null ? i : -1).filter((i) => i >= 0);

    if (uncachedIndices.length > 0) {
      const uncachedTexts = uncachedIndices.map((i) => texts[i]);
      const numbered = uncachedTexts.map((t, i) => `[${i + 1}] ${t}`).join("\n");

      const response = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [
          {
            role: "system",
            content: `Translate each numbered text to ${targetName}. Return a JSON array of translated strings in the same order.
Keep proper nouns unchanged. Output ONLY the JSON array, nothing else.
Example: ["translated 1", "translated 2"]`,
          },
          { role: "user", content: numbered },
        ],
        temperature: 0.2,
        max_tokens: uncachedTexts.join("").length * 3,
      });

      const text = response.choices[0]?.message?.content?.trim() || "[]";
      try {
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed)) {
          uncachedIndices.forEach((origIdx, j) => {
            const translated = parsed[j] || texts[origIdx];
            results[origIdx] = translated;
            // Cache
            const key = `${targetLang}:${texts[origIdx].substring(0, 100)}`;
            if (cache.size >= MAX_CACHE) {
              const firstKey = cache.keys().next().value;
              if (firstKey) cache.delete(firstKey);
            }
            cache.set(key, translated);
          });
        }
      } catch {
        // Fallback: use originals for uncached
        uncachedIndices.forEach((i) => { results[i] = texts[i]; });
      }
    }

    return NextResponse.json({ translations: results });
  } catch (error) {
    console.error("[Translate] Batch error:", error);
    return NextResponse.json({ error: "Translation failed" }, { status: 500 });
  }
}
