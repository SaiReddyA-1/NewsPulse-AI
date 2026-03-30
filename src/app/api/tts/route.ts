import { NextRequest, NextResponse } from "next/server";

// Google Cloud TTS voice mapping for all supported app languages
// Neural2 = highest quality, Wavenet = good quality, Standard = basic
const GOOGLE_VOICES: Record<string, { languageCode: string; name: string }> = {
  "en-US": { languageCode: "en-US", name: "en-US-Neural2-D" },   // Male, natural
  "hi-IN": { languageCode: "hi-IN", name: "hi-IN-Neural2-B" },   // Male Hindi
  "te-IN": { languageCode: "te-IN", name: "te-IN-Standard-B" },  // Male Telugu (no Neural2 yet)
  "ta-IN": { languageCode: "ta-IN", name: "ta-IN-Neural2-B" },   // Male Tamil
  "es-ES": { languageCode: "es-ES", name: "es-ES-Neural2-A" },   // Female Spanish
  "fr-FR": { languageCode: "fr-FR", name: "fr-FR-Neural2-A" },   // Female French
  "de-DE": { languageCode: "de-DE", name: "de-DE-Neural2-B" },   // Male German
  "ja-JP": { languageCode: "ja-JP", name: "ja-JP-Neural2-B" },   // Male Japanese
  "zh-CN": { languageCode: "cmn-CN", name: "cmn-CN-Neural2-B" }, // Male Chinese
  "ar-SA": { languageCode: "ar-XA", name: "ar-XA-Wavenet-B" },  // Male Arabic
};

export async function POST(request: NextRequest) {
  try {
    const { text, lang = "en-US" } = await request.json();

    if (!text) {
      return NextResponse.json({ error: "text required" }, { status: 400 });
    }

    if (!process.env.GOOGLE_TTS_API_KEY) {
      return NextResponse.json({ error: "Google TTS API not configured" }, { status: 503 });
    }

    const voice = GOOGLE_VOICES[lang] || GOOGLE_VOICES["en-US"];

    const response = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_TTS_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text: text.substring(0, 3000) },
          voice: {
            languageCode: voice.languageCode,
            name: voice.name,
          },
          audioConfig: {
            audioEncoding: "MP3",
            speakingRate: 0.95,
            pitch: 0,
          },
        }),
      }
    );

    if (!response.ok) {
      const err = await response.text();
      console.error("[TTS] Google error:", response.status, err);
      return NextResponse.json({ error: "TTS generation failed" }, { status: 500 });
    }

    const data = await response.json();
    const audioBuffer = Buffer.from(data.audioContent, "base64");

    return new NextResponse(audioBuffer, {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("[TTS] Error:", error);
    return NextResponse.json({ error: "TTS failed" }, { status: 500 });
  }
}
