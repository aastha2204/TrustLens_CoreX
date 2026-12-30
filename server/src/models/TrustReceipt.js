import crypto from "node:crypto";
import mongoose from "mongoose";

function generateShareToken() {
  return crypto.randomBytes(24).toString("base64url");
}

const trustReceiptSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    investigationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Investigation",
      default: null,
      index: true,
    },
    shareToken: {
      type: String,
      required: true,
      unique: true,
      default: generateShareToken,
    },
    isPublic: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    type: {
      type: String,
      enum: ["message", "url", "image", "document", "claim", "voice"],
      required: true,
    },
    analysisMode: {
      type: String,
      enum: ["live", "heuristics_only", "pending"],
      default: "heuristics_only",
    },
    analysisWarning: {
      type: String,
      default: null,
    },
    riskLevel: {
      type: String,
      enum: ["low", "moderate", "high", "critical", "unknown"],
      default: "unknown",
    },
    riskScore: {
      type: Number,
      min: 0,
      max: 100,
      default: null,
    },
    confidenceLevel: {
      type: String,
      enum: ["insufficient", "low", "medium", "high"],
      default: "insufficient",
    },
    confidenceRationale: {
      type: String,
      default: "",
    },
    snapshot: {
      verdictLabel: { type: String, default: "" },
      headline: { type: String, default: "" },
      explanation: { type: String, default: "" },
      submissionPreview: {
        url: { type: String, default: "" },
        textExcerpt: { type: String, default: "" },
        claim: { type: String, default: "" },
        file: {
          originalName: { type: String, default: null },
          mimeType: { type: String, default: null },
          sizeBytes: { type: Number, default: null },
          sha256: { type: String, default: null },
        },
      },
      findings: { type: [mongoose.Schema.Types.Mixed], default: [] },
      claims: { type: [mongoose.Schema.Types.Mixed], default: [] },
      sources: { type: [mongoose.Schema.Types.Mixed], default: [] },
      unknowns: { type: [String], default: [] },
      nextActions: { type: [mongoose.Schema.Types.Mixed], default: [] },
      capturedAt: { type: Date, default: Date.now },
      investigationCreatedAt: { type: Date, default: null },
    },
  },
  {
    timestamps: true,
  }
);

trustReceiptSchema.index({ userId: 1, createdAt: -1 });

trustReceiptSchema.methods.toOwnerJSON = function toOwnerJSON() {
  return {
    id: this._id.toString(),
    investigationId: this.investigationId ? this.investigationId.toString() : null,
    shareToken: this.shareToken,
    isPublic: Boolean(this.isPublic),
    title: this.title,
    type: this.type,
    analysisMode: this.analysisMode,
    analysisWarning: this.analysisWarning,
    riskLevel: this.riskLevel,
    riskScore: this.riskScore,
    confidenceLevel: this.confidenceLevel,
    confidenceRationale: this.confidenceRationale,
    snapshot: this.snapshot,
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

function redactSensitiveText(input) {
  if (!input || typeof input !== "string") return "";
  return input
    .replace(/(https?:\/\/[^\s"'<>?#]+)\?[^\s"'<>#]+/gi, "$1?[query redacted]")
    // Mask email addresses
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email redacted]")    // Mask likely phone numbers (8+ digits with optional separators)
    .replace(/\+?\d[\d\s().-]{7,}\d/g, "[number redacted]")
    // Mask long OTP / account 
    .replace(/\b\d{6,}\b/g, "[code redacted]");
}

function sanitizeUrlForPublic(rawUrl) {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  try {
    const parsed = new URL(rawUrl);
    return `${parsed.protocol}//${parsed.hostname}`;
  } catch {
    return "";
  }
}

trustReceiptSchema.methods.toPublicJSON = function toPublicJSON() {
  const nonSecretRef = crypto
    .createHash("sha256")
    .update(this.shareToken)
    .digest("hex")
    .slice(0, 10)
    .toUpperCase();

  const snap = this.snapshot || {};
  const sanitizedFile = snap.submissionPreview?.file?.sha256
    ? {
        originalName: null,
        mimeType: snap.submissionPreview.file.mimeType || null,
        sizeBytes: snap.submissionPreview.file.sizeBytes || null,
        sha256: snap.submissionPreview.file.sha256,
      }
    : { originalName: null, mimeType: null, sizeBytes: null, sha256: null };

  return {
    receiptRef: nonSecretRef,
    title: redactSensitiveText(this.title),
    type: this.type,
    analysisMode: this.analysisMode,
    analysisWarning: this.analysisWarning,
    riskLevel: this.riskLevel,
    riskScore: this.riskScore,
    confidenceLevel: this.confidenceLevel,
    confidenceRationale: redactSensitiveText(this.confidenceRationale || ""),
    snapshot: {
      verdictLabel: redactSensitiveText(snap.verdictLabel || ""),
      headline: redactSensitiveText(snap.headline || ""),
      explanation: redactSensitiveText(snap.explanation || ""),
      submissionPreview: {
        url: sanitizeUrlForPublic(snap.submissionPreview?.url || ""),
        textExcerpt: "",
        claim: "",
        file: sanitizedFile,
      },
      findings: (snap.findings || []).map((f) => ({
        id: f.id,
        title: redactSensitiveText(f.title || ""),
        category: f.category,
        severity: f.severity,
        origin: f.origin,
        summary: redactSensitiveText(f.summary || ""),
        evidence: f.evidence ? redactSensitiveText(f.evidence) : "",
      })),
      claims: (snap.claims || []).map((c) => ({
        id: c.id,
        statement: redactSensitiveText(c.statement || ""),
        status: c.status,
        origin: c.origin,
        reasoning: redactSensitiveText(c.reasoning || ""),
        supportingEvidence: (c.supportingEvidence || []).map(redactSensitiveText),
        contradictingEvidence: (c.contradictingEvidence || []).map(redactSensitiveText),
      })),
      sources: (snap.sources || []).map((s) => ({
        label: redactSensitiveText(s.label || ""),
        url: sanitizeUrlForPublic(s.url || ""),
        origin: s.origin,
        retrievedAt: s.retrievedAt,
        note: redactSensitiveText(s.note || ""),
      })),
      unknowns: (snap.unknowns || []).map(redactSensitiveText),
      nextActions: (snap.nextActions || []).map((a) => ({
        priority: a.priority,
        title: redactSensitiveText(a.title || ""),
        detail: redactSensitiveText(a.detail || ""),
      })),
      capturedAt: snap.capturedAt,
      investigationCreatedAt: snap.investigationCreatedAt,
    },
    savedAt: this.createdAt,
  };
};

export const TrustReceipt = mongoose.model("TrustReceipt", trustReceiptSchema);
