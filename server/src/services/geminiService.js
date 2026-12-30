import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { env } from "../config/env.js";

const geminiReportSchema = z.object({
  verdictLabel: z.string().min(2).max(80),
  headline: z.string().min(4).max(160),
  explanation: z.string().min(10).max(1200),
  riskLevel: z.enum(["low", "moderate", "high", "critical"]),
  confidenceLevel: z.enum(["insufficient", "low", "medium", "high"]),
  confidenceRationale: z.string().min(5).max(500),
  claims: z
    .array(
      z.object({
        statement: z.string().min(3).max(280),
        status: z.enum(["unverified", "supported", "contradicted", "suspicious", "insufficient"]),
        reasoning: z.string().min(3).max(500),
        supportingEvidence: z.array(z.string().max(260)).max(5).default([]),
        contradictingEvidence: z.array(z.string().max(260)).max(5).default([]),
      })
    )
    .max(8)
    .default([]),
  findings: z
    .array(
      z.object({
        title: z.string().min(3).max(120),
        severity: z.enum(["info", "low", "moderate", "high", "critical"]),
        summary: z.string().min(5).max(500),
        evidence: z.string().max(320).default(""),
      })
    )
    .max(8)
    .default([]),
  unknowns: z.array(z.string().max(280)).max(8).default([]),
  nextActions: z
    .array(
      z.object({
        priority: z.enum(["high", "medium", "low"]),
        title: z.string().min(3).max(120),
        detail: z.string().min(5).max(320),
      })
    )
    .max(6)
    .default([]),
});

function buildPrompt({ type, submission, deterministicSummary }) {
  return `You are TrustLens, a careful, evidence-first digital trust investigator.

Analyze the user submission together with the deterministic observations provided below.
CRITICAL RULES:
1. NEVER invent external URLs, fact-check citations, WHOIS dates, domain ages, or third-party scan results that are NOT in the provided observations.
2. NEVER label content definitively "fake" or "genuine" when evidence is insufficient. Use calibrated, cautious phrasing such as "Suspicious indicators present", "Likely phishing pattern", "Unverified claim — insufficient evidence", or "No obvious phishing signals observed".
3. Treat Assessment Confidence as a QUALITATIVE rating of evidence completeness (insufficient / low / medium / high), NOT a statistical probability.
4. Keep Risk Level (low / moderate / high / critical) separate from Assessment Confidence.
5. Every finding you add will be labeled "AI Inference" in the UI — explain reasoning clearly using only observed content.
6. If an image or PDF is attached, inspect its visible text, branding cues, URLs, sender pressure, or formatting anomalies directly.

Respond with a SINGLE valid JSON object matching this exact structure (no markdown fences, no prose outside JSON):
{
  "verdictLabel": "short calibrated label (e.g., Suspicious Phishing Pattern)",
  "headline": "concise 1-sentence summary",
  "explanation": "2-4 sentences explaining what was observed and why risk/confidence were rated as they were",
  "riskLevel": "low" | "moderate" | "high" | "critical",
  "confidenceLevel": "insufficient" | "low" | "medium" | "high",
  "confidenceRationale": "explain what evidence supports this confidence rating and what is missing",
  "claims": [
    {
      "statement": "specific claim from the submission",
      "status": "unverified" | "supported" | "contradicted" | "suspicious" | "insufficient",
      "reasoning": "clear reasoning",
      "supportingEvidence": ["..."],
      "contradictingEvidence": ["..."]
    }
  ],
  "findings": [
    {
      "title": "concise finding title",
      "severity": "info" | "low" | "moderate" | "high" | "critical",
      "summary": "why this matters",
      "evidence": "exact quote or visual cue observed"
    }
  ],
  "unknowns": ["specific fact that could not be verified here"],
  "nextActions": [
    {
      "priority": "high" | "medium" | "low",
      "title": "practical action",
      "detail": "brief instruction"
    }
  ]
}

SUBMISSION TYPE: ${type}
SUBMITTED TEXT: ${submission.text || "(none)"}
SUBMITTED CLAIM: ${submission.claim || "(none)"}
SUBMITTED URL: ${submission.url || "(none)"}
USER CONTEXT: ${submission.context || "(none)"}
ATTACHED FILE: ${submission.fileName ? `${submission.fileName} (${submission.fileMime})` : "(none)"}

DETERMINISTIC OBSERVATIONS (already computed by TrustLens backend):
${JSON.stringify(deterministicSummary, null, 2)}
`;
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

export async function runGeminiAnalysis({
  type,
  submission,
  deterministicSummary,
  fileBuffer = null,
  fileMime = null,
}) {
  if (!env.hasGeminiKey) {
    return {
      available: false,
      mode: "heuristics_only",
      model: null,
      reason: "GEMINI_API_KEY is not configured in server/.env. Returned deterministic checks only.",
      data: null,
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
    const prompt = buildPrompt({ type, submission, deterministicSummary });

    const parts = [{ text: prompt }];

    // Attach image or PDF directly for multimodal analysis (capped at 4 MB inline)
    if (
      fileBuffer &&
      fileMime &&
      fileBuffer.length <= 4 * 1024 * 1024 &&
      (fileMime.startsWith("image/") || fileMime === "application/pdf")
    ) {
      parts.push({
        inlineData: {
          mimeType: fileMime,
          data: fileBuffer.toString("base64"),
        },
      });
    }

    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: [{ role: "user", parts }],
      config: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return {
        available: false,
        mode: "heuristics_only",
        model: env.geminiModel,
        reason: "Gemini returned an empty response. Returned deterministic checks only.",
        data: null,
      };
    }

    let jsonObj;
    try {
      jsonObj = JSON.parse(extractJsonText(rawText));
    } catch {
      return {
        available: false,
        mode: "heuristics_only",
        model: env.geminiModel,
        reason: "Gemini response could not be parsed as valid JSON. Returned deterministic checks only.",
        data: null,
      };
    }

    const parsed = geminiReportSchema.safeParse(jsonObj);
    if (!parsed.success) {
      return {
        available: false,
        mode: "heuristics_only",
        model: env.geminiModel,
        reason: "Gemini response failed structured schema validation. Returned deterministic checks only.",
        data: null,
      };
    }

    return {
      available: true,
      mode: "live",
      model: env.geminiModel,
      reason: null,
      data: parsed.data,
    };
  } catch (err) {
    return {
      available: false,
      mode: "heuristics_only",
      model: env.geminiModel,
      reason: `Gemini API call failed: ${err.message || "unknown error"}. Returned deterministic checks only.`,
      data: null,
    };
  }
}
