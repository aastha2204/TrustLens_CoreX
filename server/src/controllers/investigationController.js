import mongoose from "mongoose";
import { Investigation } from "../models/Investigation.js";
import { isDemoMode } from "../config/db.js";
import {
  createDemoInvestigation,
  deleteDemoInvestigation,
  getDemoInvestigation,
  listDemoInvestigations,
} from "../services/demoStore.js";
import { isAudioMimeType, validateAndInspectFile } from "../services/mediaChecks.js";
import {
  createInitialStages,
  runDemoInvestigationPipeline,
  runInvestigationPipeline,
} from "../services/investigationRunner.js";

const VALID_TYPES = new Set(["auto", "message", "url", "image", "document", "claim", "voice"]);
const VALID_LANGUAGES = new Set(["auto", "english", "hindi", "hinglish"]);

function detectType(requested, { text, url, claim, file }) {
  if (file && isAudioMimeType(file.mimetype)) return "voice";
  if (requested && requested !== "auto" && VALID_TYPES.has(requested)) {
    return requested;
  }
  if (file) {
    return file.mimetype.startsWith("image/") ? "image" : "document";
  }
  if (url && !text && !claim) return "url";
  if (claim && !text) return "claim";
  return "message";
}

function buildTitle({ type, text, url, claim, file }) {
  if (type === "voice" && file) return `Voice check: ${file.originalname.slice(0, 72)}`;
  if (url) {
    try {
      const u = new URL(url);
      return `URL check: ${u.hostname}`;
    } catch {
      return `URL check: ${url.slice(0, 60)}`;
    }
  }
  if (file) return `File check: ${file.originalname.slice(0, 80)}`;
  const raw = (claim || text || "").replace(/\s+/g, " ").trim();
  if (raw) return raw.length > 72 ? `${raw.slice(0, 72)}…` : raw;
  return `${type.charAt(0).toUpperCase() + type.slice(1)} investigation`;
}

function serializeInvestigation(doc) {
  const obj = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    id: obj.id || obj._id.toString(),
    title: obj.title,
    type: obj.type,
    status: obj.status,
    analysisMode: obj.analysisMode,
    analysisWarning: obj.analysisWarning,
    aiModel: obj.aiModel,
    riskLevel: obj.riskLevel,
    riskScore: obj.riskScore,
    confidenceLevel: obj.confidenceLevel,
    confidenceRationale: obj.confidenceRationale,
    submission: obj.submission,
    summary: obj.summary,
    pipelineStages: obj.pipelineStages || [],
    claims: obj.claims || [],
    findings: obj.findings || [],
    sources: obj.sources || [],
    unknowns: obj.unknowns || [],
    nextActions: obj.nextActions || [],
    rawSignals: obj.rawSignals || null,
    voiceData: obj.voiceData || null,
    graphNodes: obj.graphNodes || [],
    graphEdges: obj.graphEdges || [],
    durationMs: obj.durationMs,
    completedAt: obj.completedAt,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
    isSampleData: Boolean(obj.isSampleData),
  };
}

export async function createInvestigation(req, res, next) {
  try {
    const requestedType = String(req.body?.type || "auto").toLowerCase();
    const requestedLanguage = String(req.body?.language || "auto").toLowerCase();
    const language = VALID_LANGUAGES.has(requestedLanguage) ? requestedLanguage : "auto";
    const text = String(req.body?.text || "").trim().slice(0, 12000);
    const url = String(req.body?.url || "").trim().slice(0, 2048);
    const claim = String(req.body?.claim || "").trim().slice(0, 4000);
    const context = String(req.body?.context || "").trim().slice(0, 1500);
    const file = req.file || null;

    if (!VALID_TYPES.has(requestedType)) {
      return res.status(400).json({ ok: false, error: "Invalid investigation type." });
    }

    if (!text && !url && !claim && !file) {
      return res.status(400).json({
        ok: false,
        error: "Provide a message, claim, URL, or supported file to investigate.",
      });
    }

    if (url) {
      let parsed;
      try {
        parsed = new URL(url);
      } catch {
        return res.status(400).json({
          ok: false,
          error: "Enter a valid full URL starting with http:// or https://.",
          fieldErrors: { url: "Malformed URL syntax." },
        });
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return res.status(400).json({
          ok: false,
          error: "Only http:// and https:// URLs are supported.",
          fieldErrors: { url: "Unsupported URL scheme." },
        });
      }
    }

    // Validate file magic bytes synchronously before queuing the investigation
    if (file) {
      const check = validateAndInspectFile(file);
      if (!check.valid) {
        return res.status(400).json({
          ok: false,
          error: check.error,
          fieldErrors: { file: check.error },
        });
      }
    }

    const resolvedType = detectType(requestedType, { text, url, claim, file });
    const title = buildTitle({ type: resolvedType, text, url, claim, file });

    const basePayload = {
      title,
      type: resolvedType,
      status: "analyzing",
      analysisMode: "pending",
      submission: {
        text,
        url,
        claim,
        context,
        file: file
          ? {
              originalName: String(file.originalname || "upload").slice(0, 160),
              mimeType: file.mimetype,
              sizeBytes: file.size,
              sha256: null,
              metadata: null,
            }
          : {
              originalName: null,
              mimeType: null,
              sizeBytes: null,
              sha256: null,
              metadata: null,
            },
      },
      pipelineStages: createInitialStages(resolvedType),
      voiceData:
        resolvedType === "voice"
          ? { language, detectedLanguage: null, transcriptionMode: "none", transcriptionNote: null, transcript: [] }
          : undefined,
    };

    if (isDemoMode()) {
      const demoDoc = createDemoInvestigation(basePayload);
      // Run synchronously in Demo Mode so Vercel serverless returns completed real Gemini/heuristic results
      await runDemoInvestigationPipeline(demoDoc, file);
      return res.status(201).json({
        ok: true,
        demoMode: true,
        investigation: serializeInvestigation(demoDoc),
      });
    }

    const doc = await Investigation.create({
      userId: req.user._id,
      ...basePayload,
    });

    // Execute real multi-stage pipeline asynchronously (stages update MongoDB live)
    setImmediate(() => {
      runInvestigationPipeline(doc._id, file);
    });

    return res.status(202).json({
      ok: true,
      investigation: serializeInvestigation(doc),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listInvestigations(req, res, next) {
  try {
    const typeFilter = String(req.query.type || "").toLowerCase();
    const riskFilter = String(req.query.risk || "").toLowerCase();
    const search = String(req.query.q || "").trim();
    const sortKey = String(req.query.sort || "newest").toLowerCase();

    if (isDemoMode()) {
      return res.status(200).json({
        ok: true,
        demoMode: true,
        investigations: listDemoInvestigations({
          type: typeFilter,
          risk: riskFilter,
          q: search,
          sort: sortKey,
        }),
      });
    }

    const query = { userId: req.user._id };

    if (["message", "url", "image", "document", "claim", "voice"].includes(typeFilter)) {
      query.type = typeFilter;
    }
    if (["low", "moderate", "high", "critical", "unknown"].includes(riskFilter)) {
      query.riskLevel = riskFilter;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const rx = new RegExp(escaped, "i");
      query.$or = [
        { title: rx },
        { "submission.url": rx },
        { "submission.text": rx },
        { "submission.claim": rx },
      ];
    }

    const sortSpec =
      sortKey === "oldest"
        ? { createdAt: 1 }
        : sortKey === "risk_desc"
        ? { riskScore: -1, createdAt: -1 }
        : { createdAt: -1 };

    const items = await Investigation.find(query)
      .sort(sortSpec)
      .limit(100)
      .select("title type status analysisMode riskLevel riskScore confidenceLevel createdAt completedAt")
      .lean();

    return res.status(200).json({
      ok: true,
      investigations: items.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        type: item.type,
        status: item.status,
        analysisMode: item.analysisMode,
        riskLevel: item.riskLevel,
        riskScore: item.riskScore,
        confidenceLevel: item.confidenceLevel,
        createdAt: item.createdAt,
        completedAt: item.completedAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getInvestigationById(req, res, next) {
  try {
    const { id } = req.params;
    if (isDemoMode()) {
      const demoDoc = getDemoInvestigation(id);
      if (!demoDoc) {
        return res.status(404).json({ ok: false, error: "Investigation not found." });
      }
      return res.status(200).json({
        ok: true,
        demoMode: true,
        investigation: serializeInvestigation(demoDoc),
      });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: "Invalid investigation ID." });
    }

    const doc = await Investigation.findOne({ _id: id, userId: req.user._id });
    if (!doc) {
      return res.status(404).json({ ok: false, error: "Investigation not found." });
    }

    return res.status(200).json({
      ok: true,
      investigation: serializeInvestigation(doc),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteInvestigation(req, res, next) {
  try {
    const { id } = req.params;
    if (isDemoMode()) {
      const ok = deleteDemoInvestigation(id);
      if (!ok) {
        return res.status(404).json({ ok: false, error: "Investigation not found." });
      }
      return res.status(200).json({ ok: true, demoMode: true, message: "Investigation deleted." });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: "Invalid investigation ID." });
    }

    const deleted = await Investigation.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ ok: false, error: "Investigation not found." });
    }

    return res.status(200).json({ ok: true, message: "Investigation deleted." });
  } catch (err) {
    return next(err);
  }
}
