import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env.js";

const transcriptSchema = z.object({
  detectedLanguage: z.string().max(60).default("Unknown"),
  segments: z
    .array(
      z.object({
        startSec: z.number().min(0).max(7200).nullable().default(null),
        endSec: z.number().min(0).max(7200).nullable().default(null),
        speaker: z.string().max(40).default("Speaker"),
        text: z.string().min(1).max(600),
        suspicious: z.boolean().default(false),
        tactic: z
          .enum([
            "none",
            "otp_pin",
            "urgent_payment",
            "impersonation",
            "threat_pressure",
            "personal_info",
            "reward_lure",
            "suspicious_link",
          ])
          .default("none"),
        explanation: z.string().max(240).default(""),
      })
    )
    .max(60)
    .default([]),
});

function normalizeAudioMimeForGemini(mimeType) {
  const m = String(mimeType || "").toLowerCase();
  if (m === "audio/mp3") return "audio/mpeg";
  if (m === "audio/x-wav" || m === "audio/wave") return "audio/wav";
  if (m === "audio/x-m4a" || m === "audio/m4a") return "audio/mp4";
  return m || "audio/mpeg";
}

function extractJsonText(rawText) {
  const trimmed = String(rawText || "").trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced) return fenced[1].trim();
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

const LANGUAGE_HINT = {
  auto: "Auto-detect the spoken language (English, Hindi, Hinglish, or other). Preserve Hindi/Hinglish words faithfully.",
  english: "The recording is primarily in English.",
  hindi: "The recording is primarily in Hindi (you may transcribe in Devanagari or natural transliteration).",
  hinglish: "The recording is in Hinglish (mixed Hindi and English). Transcribe naturally in Roman script.",
};

/**
 * Transcribes uploaded audio using Gemini multimodal speech understanding
 * and tags individual spoken sentences with scam manipulation tactics.
 * Does NOT claim voice-clone or deepfake detection.
 */
export async function transcribeAndInspectAudio({
  fileBuffer,
  mimeType,
  language = "auto",
}) {
  if (!env.hasGeminiKey) {
    return {
      available: false,
      mode: "unavailable",
      reason: "GEMINI_API_KEY is not configured in server/.env. Speech transcription could not run.",
      detectedLanguage: null,
      segments: [],
      fullText: "",
    };
  }

  if (!fileBuffer || fileBuffer.length === 0) {
    return {
      available: false,
      mode: "unavailable",
      reason: "Empty audio buffer received.",
      detectedLanguage: null,
      segments: [],
      fullText: "",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    const geminiMime = normalizeAudioMimeForGemini(mimeType);
    const langInstruction = LANGUAGE_HINT[language] || LANGUAGE_HINT.auto;

    const prompt = `You are VoiceGuard, an accurate speech-to-text transcription and spoken scam-tactic analyzer.

Listen carefully to the attached audio recording and:
1. Transcribe the spoken conversation into short sentence-level segments with best-effort start/end timestamps in seconds (use null if uncertain).
2. ${langInstruction}
3. For each segment, decide if it contains a scam manipulation tactic:
   - "otp_pin": asks for OTP, PIN, CVV, password, or verification code
   - "urgent_payment": demands immediate money transfer, UPI, fee, gift card, or crypto
   - "impersonation": claims to be a bank, police, customs, courier, tax, or government official
   - "threat_pressure": threatens account blocking, arrest, legal case, or extreme urgency
   - "personal_info": asks for ID, Aadhaar, PAN, DOB, bank account, or card details
   - "reward_lure": promises lottery, prize, cashback, easy job money, or unclaimed refund
   - "suspicious_link": directs caller to click/open a link or install remote-access software
   - "none": ordinary / non-suspicious speech
4. If suspicious, write a concise 1-line plain-language explanation (max 15 words).
5. DO NOT fabricate dialogue that is not audible. If the audio is silent or unintelligible, return an empty segments array.
6. DO NOT claim the voice is AI-generated, cloned, or deepfake.

Return ONLY valid JSON matching:
{
  "detectedLanguage": "English | Hindi | Hinglish | ...",
  "segments": [
    {
      "startSec": 0,
      "endSec": 4.2,
      "speaker": "Caller",
      "text": "...",
      "suspicious": false,
      "tactic": "none",
      "explanation": ""
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: geminiMime,
                data: fileBuffer.toString("base64"),
              },
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        temperature: 0.1,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return {
        available: false,
        mode: "unavailable",
        reason: "Gemini returned an empty transcription response.",
        detectedLanguage: null,
        segments: [],
        fullText: "",
      };
    }

    const parsedJson = JSON.parse(extractJsonText(rawText));
    const validated = transcriptSchema.safeParse(parsedJson);
    if (!validated.success) {
      return {
        available: false,
        mode: "unavailable",
        reason: "Transcription response did not match the expected schema.",
        detectedLanguage: null,
        segments: [],
        fullText: "",
      };
    }

    const fullText = validated.data.segments.map((s) => s.text).join(" ").trim();
    return {
      available: true,
      mode: "live",
      reason: null,
      detectedLanguage: validated.data.detectedLanguage,
      segments: validated.data.segments,
      fullText,
    };
  } catch (err) {
    return {
      available: false,
      mode: "unavailable",
      reason: `Speech transcription failed: ${err.message || "unknown error"}.`,
      detectedLanguage: null,
      segments: [],
      fullText: "",
    };
  }
}
