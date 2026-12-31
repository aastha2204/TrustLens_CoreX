import { Investigation } from "../models/Investigation.js";
import { analyzeText } from "./textChecks.js";
import { analyzeUrls } from "./urlChecks.js";
import { validateAndInspectFile } from "./mediaChecks.js";
import { runGeminiAnalysis } from "./geminiService.js";
import { transcribeAndInspectAudio } from "./voiceService.js";

const RISK_ORDER = ["low", "moderate", "high", "critical"];

export function createInitialStages(type = "message") {
  if (type === "voice") {
    return [
      { key: "validate", label: "Validate audio", status: "completed", detail: "Format & size passed", updatedAt: new Date() },
      { key: "media", label: "Processing audio", status: "pending", detail: "Waiting", updatedAt: null },
      { key: "speech", label: "Transcribing speech", status: "pending", detail: "Waiting", updatedAt: null },
      { key: "text", label: "Identifying scam tactics", status: "pending", detail: "Waiting", updatedAt: null },
      { key: "url", label: "Checking spoken links", status: "pending", detail: "Waiting", updatedAt: null },
      { key: "ai", label: "Analysing suspicious statements", status: "pending", detail: "Waiting", updatedAt: null },
      { key: "synthesis", label: "Generating report", status: "pending", detail: "Waiting", updatedAt: null },
    ];
  }
  return [
    { key: "validate", label: "Validate submission", status: "completed", detail: "Inputs passed validation", updatedAt: new Date() },
    { key: "media", label: "File signature & metadata", status: "pending", detail: "Waiting", updatedAt: null },
    { key: "text", label: "Text signal & entity extraction", status: "pending", detail: "Waiting", updatedAt: null },
    { key: "url", label: "URL checks & SSRF-safe probe", status: "pending", detail: "Waiting", updatedAt: null },
    { key: "ai", label: "Gemini contextual analysis", status: "pending", detail: "Waiting", updatedAt: null },
    { key: "synthesis", label: "Report synthesis & persistence", status: "pending", detail: "Waiting", updatedAt: null },
  ];
}

async function setStage(id, key, status, detail) {
  await Investigation.updateOne(
    { _id: id, "pipelineStages.key": key },
    {
      $set: {
        "pipelineStages.$.status": status,
        "pipelineStages.$.detail": detail,
        "pipelineStages.$.updatedAt": new Date(),
      },
    }
  );
}

function scoreToRiskLevel(score) {
  if (score >= 78) return "critical";
  if (score >= 52) return "high";
  if (score >= 25) return "moderate";
  return "low";
}

function mergeRiskLevel(heuristicScore, aiRiskLevel) {
  const heuristicLevel = scoreToRiskLevel(heuristicScore);
  if (!aiRiskLevel) return { riskLevel: heuristicLevel, riskScore: heuristicScore };

  const hIdx = RISK_ORDER.indexOf(heuristicLevel);
  const aIdx = RISK_ORDER.indexOf(aiRiskLevel);
  const chosenIdx = Math.max(hIdx, Math.round((hIdx + aIdx) / 2));
  const mergedScore =
    aIdx > hIdx
      ? Math.min(95, Math.max(heuristicScore, [18, 45, 70, 88][aIdx]))
      : heuristicScore;
  return { riskLevel: RISK_ORDER[chosenIdx] || heuristicLevel, riskScore: mergedScore };
}

function buildDefaultActions(riskLevel, hasUrls, hasTextSignals) {
  const actions = [];
  if (riskLevel === "high" || riskLevel === "critical") {
    actions.push({
      priority: "high",
      title: "Do not click links, reply, or share codes",
      detail: "Pause all interaction with the sender until you confirm the request through an official, independently found channel.",
    });
    actions.push({
      priority: "high",
      title: "Protect compromised credentials immediately",
      detail: "If you already entered a password or OTP, change the password on the official site, enable MFA, and notify your bank/provider.",
    });
  } else if (riskLevel === "moderate") {
    actions.push({
      priority: "medium",
      title: "Verify independently before acting",
      detail: "Navigate directly to the organization's official website or contact number rather than using contact details from the submission.",
    });
  } else {
    actions.push({
      priority: "low",
      title: "Stay cautious despite low observed indicators",
      detail: "Absence of obvious red flags does not guarantee authenticity. Confirm high-stakes requests through a second channel.",
    });
  }

  if (hasUrls) {
    actions.push({
      priority: riskLevel === "high" || riskLevel === "critical" ? "high" : "medium",
      title: "Inspect the root domain carefully",
      detail: "Check the exact domain right before the first slash and watch for lookalike spellings, extra hyphens, or unexpected TLDs.",
    });
  }

  if (hasTextSignals) {
    actions.push({
      priority: "medium",
      title: "Preserve screenshots & message headers",
      detail: "If you need to report fraud or dispute a charge, save a Trust Receipt and preserve the original sender details.",
    });
  }

  return actions;
}

function buildGraphData({ title, type, urlResult, textResult, claims, findings }) {
  const nodes = [
    { id: "sub-0", label: title.slice(0, 42), kind: "submission", risk: "neutral", detail: `Type: ${type}` },
  ];
  const edges = [];

  (urlResult?.urls || []).slice(0, 4).forEach((u, idx) => {
    const id = `url-${idx}`;
    nodes.push({ id, label: u.rootDomain || u.url.slice(0, 32), kind: "domain", risk: u.valid ? "neutral" : "moderate", detail: u.url });
    edges.push({ from: "sub-0", to: id, label: "contains_link" });
  });

  (textResult?.entities?.emails || []).slice(0, 3).forEach((em, idx) => {
    const id = `email-${idx}`;
    nodes.push({ id, label: em, kind: "entity", risk: "neutral", detail: "Extracted email address" });
    edges.push({ from: "sub-0", to: id, label: "mentions_contact" });
  });

  (claims || []).slice(0, 4).forEach((c, idx) => {
    const id = c.id || `claim-${idx}`;
    nodes.push({ id, label: c.statement.slice(0, 38), kind: "claim", risk: c.status === "suspicious" ? "high" : "neutral", detail: c.statement });
    edges.push({ from: "sub-0", to: id, label: "makes_claim" });
  });

  findings
    .filter((f) => f.severity === "high" || f.severity === "critical" || f.severity === "moderate")
    .slice(0, 5)
    .forEach((f, idx) => {
      const id = `sig-${idx}`;
      nodes.push({ id, label: f.title.slice(0, 36), kind: "signal", risk: f.severity, detail: f.summary });
      edges.push({ from: "sub-0", to: id, label: f.origin === "inference" ? "inferred_signal" : "observed_signal" });
    });

  return { nodes, edges };
}

export async function runInvestigationPipeline(investigationId, uploadedFile = null) {
  const startedAt = Date.now();

  try {
    const doc = await Investigation.findById(investigationId);
    if (!doc) return;

    await executeInvestigationCore({
      doc,
      uploadedFile,
      startedAt,
      setStage: (key, status, detail) => setStage(investigationId, key, status, detail),
      saveDoc: () => doc.save(),
    });
  } catch (err) {
    console.error("[investigationRunner] Pipeline failed:", err);
    await Investigation.updateOne(
      { _id: investigationId },
      {
        $set: {
          status: "failed",
          analysisWarning: `Investigation pipeline failed: ${err.message}`,
          durationMs: Date.now() - startedAt,
        },
      }
    );
  }
}

export async function runDemoInvestigationPipeline(doc, uploadedFile = null) {
  const startedAt = Date.now();
  try {
    await executeInvestigationCore({
      doc,
      uploadedFile,
      startedAt,
      setStage: async (key, status, detail) => {
        const s = doc.pipelineStages.find((p) => p.key === key);
        if (s) {
          s.status = status;
          s.detail = detail;
          s.updatedAt = new Date().toISOString();
        }
      },
      saveDoc: async () => {
        doc.updatedAt = new Date().toISOString();
      },
    });
  } catch (err) {
    console.error("[investigationRunner] Demo pipeline failed:", err);
    doc.status = "failed";
    doc.analysisWarning = `Investigation pipeline failed: ${err.message}`;
    doc.durationMs = Date.now() - startedAt;
    doc.updatedAt = new Date().toISOString();
  }
  return doc;
}

async function executeInvestigationCore({ doc, uploadedFile, startedAt, setStage: markStage, saveDoc }) {
    const unknowns = [];
    const findings = [];
    const sources = [];
    let totalHeuristicScore = 0;

    // Stage 2: Media / File Metadata
    let mediaResult = { provided: false };
    let fileText = "";
    if (uploadedFile) {
      await markStage("media", "running", "Verifying magic bytes & computing SHA-256...");
      mediaResult = validateAndInspectFile(uploadedFile);
      if (mediaResult.valid) {
        fileText = mediaResult.extractedText || "";
        findings.push(...mediaResult.findings);
        unknowns.push(...mediaResult.unknowns);
        totalHeuristicScore += mediaResult.riskDelta;
        doc.submission.file = mediaResult.fileInfo;
        await markStage(
          "media",
          "completed",
          `Verified ${mediaResult.fileInfo.mimeType} · SHA-256 recorded`
        );
      } else {
        await markStage("media", "failed", mediaResult.error || "Invalid file");
      }
    } else {
      await markStage("media", "skipped", "No file attached");
    }

    // Stage 2b: Speech-to-text transcription for VoiceGuard submissions
    let transcriptText = "";
    if (doc.type === "voice" && uploadedFile && mediaResult.valid) {
      await markStage("speech", "running", "Transcribing spoken conversation...");
      const speech = await transcribeAndInspectAudio({
        fileBuffer: uploadedFile.buffer,
        mimeType: uploadedFile.mimetype,
        language: doc.voiceData?.language || "auto",
      });

      if (speech.available) {
        transcriptText = speech.fullText || "";
        doc.voiceData = {
          language: doc.voiceData?.language || "auto",
          detectedLanguage: speech.detectedLanguage,
          transcriptionMode: "live",
          transcriptionNote: null,
          transcript: speech.segments,
        };
        const tacticLabel = {
          otp_pin: "OTP or PIN request",
          urgent_payment: "Urgent payment demand",
          impersonation: "Bank or official impersonation",
          threat_pressure: "Threat or pressure tactic",
          personal_info: "Personal information request",
          reward_lure: "Suspicious offer or reward",
          suspicious_link: "Suspicious link or app prompt",
        };
        speech.segments
          .filter((s) => s.suspicious)
          .slice(0, 6)
          .forEach((s, idx) => {
            findings.push({
              id: `voice-seg-${idx + 1}`,
              title: tacticLabel[s.tactic] || "Suspicious spoken statement",
              category: "voice",
              severity:
                s.tactic === "otp_pin" || s.tactic === "urgent_payment"
                  ? "critical"
                  : s.tactic === "threat_pressure" || s.tactic === "impersonation"
                  ? "high"
                  : "moderate",
              origin: "inference",
              summary: s.explanation || "Flagged inside transcribed audio.",
              evidence: s.text,
              sourceRef: null,
            });
            totalHeuristicScore +=
              s.tactic === "otp_pin" || s.tactic === "urgent_payment" ? 24 : 14;
          });
        await markStage(
          "speech",
          "completed",
          `Transcribed ${speech.segments.length} segment(s) (${speech.detectedLanguage || "detected"})`
        );
      } else {
        doc.voiceData = {
          language: doc.voiceData?.language || "auto",
          detectedLanguage: null,
          transcriptionMode: "unavailable",
          transcriptionNote: speech.reason || "Speech transcription unavailable.",
          transcript: [],
        };
        unknowns.push(speech.reason || "Speech transcription could not be completed.");
        await markStage(
          "speech",
          "skipped",
          speech.reason || "Transcription unavailable"
        );
      }
    }

    // Stage 3: Text Checks
    const combinedText = [doc.submission.text, doc.submission.claim, fileText, transcriptText]
      .filter(Boolean)
      .join("\n\n")
      .trim();

    let textResult = {
      analyzed: false,
      riskDelta: 0,
      findings: [],
      entities: { urls: [], emails: [], phones: [], upiIds: [], cryptoAddresses: [] },
      claims: [],
      triggeredSignals: [],
    };

    if (combinedText) {
      await markStage("text", "running", "Scanning text signals & extracting entities...");
      textResult = analyzeText(combinedText);
      findings.push(...textResult.findings);
      totalHeuristicScore += textResult.riskDelta;
      await markStage(
        "text",
        "completed",
        `${textResult.triggeredSignals.length} signal(s), ${textResult.entities.urls.length} link(s) found`
      );
    } else {
      await markStage("text", "skipped", "No text provided");
    }

    // Stage 4: URL Checks + SSRF-safe probe
    const allUrls = [
      ...(doc.submission.url ? [doc.submission.url] : []),
      ...(textResult.entities.urls || []),
    ];

    let urlResult = { checkedCount: 0, riskDelta: 0, findings: [], sources: [], unknowns: [], urls: [] };
    if (allUrls.length > 0) {
      await markStage(
        "url",
        "running",
        `Inspecting ${Math.min(allUrls.length, 5)} URL(s) with SSRF guard...`
      );
      urlResult = await analyzeUrls(allUrls, { probeRemote: true });
      findings.push(...urlResult.findings);
      sources.push(...urlResult.sources);
      unknowns.push(...urlResult.unknowns);
      totalHeuristicScore += urlResult.riskDelta;
      const probedCount = urlResult.sources.length;
      await markStage(
        "url",
        "completed",
        `Checked ${urlResult.checkedCount} URL(s) · ${probedCount} safe metadata probe(s) succeeded`
      );
    } else {
      await markStage("url", "skipped", "No URLs submitted or found in text");
    }

    totalHeuristicScore = Math.min(95, totalHeuristicScore);

    // Stage 5: Gemini Contextual Analysis
    await markStage("ai", "running", "Checking Gemini API configuration...");
    const aiResult = await runGeminiAnalysis({
      type: doc.type,
      submission: {
        text: doc.submission.text || transcriptText,
        claim: doc.submission.claim,
        url: doc.submission.url,
        context: doc.submission.context,
        fileName: doc.submission.file?.originalName || null,
        fileMime: doc.submission.file?.mimeType || null,
      },
      deterministicSummary: {
        heuristicRiskScore: totalHeuristicScore,
        triggeredTextSignals: textResult.triggeredSignals,
        extractedEntities: textResult.entities,
        urlSummaries: urlResult.urls,
        deterministicFindings: findings.map((f) => ({
          title: f.title,
          severity: f.severity,
          origin: f.origin,
          evidence: f.evidence,
        })),
      },
      fileBuffer: doc.type === "voice" ? null : uploadedFile?.buffer || null,
      fileMime: doc.type === "voice" ? null : uploadedFile?.mimetype || null,
    });

    if (aiResult.available && aiResult.data) {
      await markStage(
        "ai",
        "completed",
        `Structured contextual review via ${aiResult.model}`
      );
    } else {
      await markStage(
        "ai",
        "skipped",
        aiResult.reason || "Gemini unavailable — heuristics only"
      );
    }

    // Stage 6: Synthesis
    await markStage("synthesis", "running", "Merging evidence & saving report...");

    const aiFindings = (aiResult.data?.findings || []).map((f, idx) => ({
      id: `ai-${idx + 1}`,
      title: f.title,
      category: "contextual_ai",
      severity: f.severity,
      origin: "inference",
      summary: f.summary,
      evidence: f.evidence,
      sourceRef: null,
    }));
    const finalFindings = [...findings, ...aiFindings];

    const claims =
      aiResult.data?.claims?.length > 0
        ? aiResult.data.claims.map((c, idx) => ({
            id: `claim-${idx + 1}`,
            statement: c.statement,
            status: c.status,
            origin: "inference",
            reasoning: c.reasoning,
            supportingEvidence: c.supportingEvidence || [],
            contradictingEvidence: c.contradictingEvidence || [],
          }))
        : textResult.claims;

    const mergedUnknowns = [
      ...new Set([...unknowns, ...(aiResult.data?.unknowns || [])]),
    ];

    if (!aiResult.available) {
      mergedUnknowns.unshift(
        "AI contextual reasoning was NOT performed for this report (heuristics-only mode). Results rely strictly on deterministic checks."
      );
    }

    const { riskLevel, riskScore } = mergeRiskLevel(
      totalHeuristicScore,
      aiResult.data?.riskLevel || null
    );

    let confidenceLevel = "insufficient";
    let confidenceRationale = "";
    if (aiResult.available && aiResult.data) {
      confidenceLevel = aiResult.data.confidenceLevel;
      confidenceRationale = `${aiResult.data.confidenceRationale} (Qualitative rating of evidence completeness — not a statistical probability.)`;
    } else {
      const observedStrong = finalFindings.some(
        (f) => f.severity === "high" || f.severity === "critical"
      );
      if (observedStrong) {
        confidenceLevel = "medium";
        confidenceRationale =
          "Multiple concrete heuristic indicators were directly observed, though external threat feeds and AI contextual review were unavailable.";
      } else if (urlResult.sources.length > 0 || textResult.analyzed || mediaResult.valid) {
        confidenceLevel = "low";
        confidenceRationale =
          "Deterministic checks ran without external fact-check databases or AI contextual review, so benign or subtle scams cannot be ruled out.";
      } else {
        confidenceLevel = "insufficient";
        confidenceRationale =
          "Insufficient observable evidence was available to rate confidence reliably.";
      }
    }

    const defaultVerdictMap = {
      critical: "Critical Risk Indicators Observed",
      high: "High-Risk Scam/Phishing Indicators",
      moderate: "Caution — Suspicious Signals Present",
      low: "Low Observed Risk (Unverified Externally)",
    };

    const summary = aiResult.data
      ? {
          verdictLabel: aiResult.data.verdictLabel,
          headline: aiResult.data.headline,
          explanation: aiResult.data.explanation,
        }
      : {
          verdictLabel: defaultVerdictMap[riskLevel] || "Unverified Submission",
          headline:
            riskLevel === "low"
              ? "No strong heuristic red flags were observed, but external verification is incomplete."
              : `Deterministic checks flagged ${finalFindings.filter((f) => f.severity !== "info").length} indicator(s) requiring caution.`,
          explanation:
            "This report was generated in heuristics-only mode using deterministic URL, text, and file checks. Because Gemini AI analysis and third-party threat feeds were not active, treat this assessment as a starting point and verify high-stakes requests independently.",
        };

    const nextActions =
      aiResult.data?.nextActions?.length > 0
        ? aiResult.data.nextActions
        : buildDefaultActions(
            riskLevel,
            urlResult.checkedCount > 0,
            textResult.triggeredSignals.length > 0
          );

    const graph = buildGraphData({
      title: doc.title,
      type: doc.type,
      urlResult,
      textResult,
      claims,
      findings: finalFindings,
    });

    doc.analysisMode = aiResult.available ? "live" : "heuristics_only";
    doc.analysisWarning = aiResult.available ? null : aiResult.reason;
    doc.aiModel = aiResult.available ? aiResult.model : null;
    doc.status = "completed";
    doc.riskLevel = riskLevel;
    doc.riskScore = riskScore;
    doc.confidenceLevel = confidenceLevel;
    doc.confidenceRationale = confidenceRationale;
    doc.summary = summary;
    doc.claims = claims;
    doc.findings = finalFindings;
    doc.sources = sources;
    doc.unknowns = mergedUnknowns;
    doc.nextActions = nextActions;
    doc.rawSignals = {
      textTriggered: textResult.triggeredSignals,
      entities: textResult.entities,
      urlSummaries: urlResult.urls,
    };
    doc.graphNodes = graph.nodes;
    doc.graphEdges = graph.edges;
    doc.durationMs = Date.now() - startedAt;
    doc.completedAt = new Date();

    const synthStage = doc.pipelineStages.find((s) => s.key === "synthesis");
    if (synthStage) {
      synthStage.status = "completed";
      synthStage.detail = `Report saved (${doc.durationMs}ms)`;
      synthStage.updatedAt = new Date();
    }

    await saveDoc();
}
