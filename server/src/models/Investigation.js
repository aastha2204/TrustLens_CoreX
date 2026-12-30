import mongoose from "mongoose";

const pipelineStageSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "running", "completed", "skipped", "failed"],
      default: "pending",
    },
    detail: { type: String, default: "" },
    updatedAt: { type: Date, default: null },
  },
  { _id: false }
);

const findingSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, default: "general" },
    severity: {
      type: String,
      enum: ["info", "low", "moderate", "high", "critical"],
      default: "info",
    },
    origin: {
      type: String,
      enum: ["observed", "external", "inference"],
      default: "observed",
    },
    summary: { type: String, default: "" },
    evidence: { type: String, default: "" },
    sourceRef: { type: String, default: null },
  },
  { _id: false }
);

const claimSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    statement: { type: String, required: true },
    status: {
      type: String,
      enum: ["unverified", "supported", "contradicted", "suspicious", "insufficient"],
      default: "unverified",
    },
    origin: {
      type: String,
      enum: ["observed", "external", "inference"],
      default: "observed",
    },
    reasoning: { type: String, default: "" },
    supportingEvidence: { type: [String], default: [] },
    contradictingEvidence: { type: [String], default: [] },
  },
  { _id: false }
);

const sourceSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    url: { type: String, default: null },
    origin: {
      type: String,
      enum: ["observed", "external"],
      default: "external",
    },
    retrievedAt: { type: Date, default: Date.now },
    note: { type: String, default: "" },
  },
  { _id: false }
);

const actionSchema = new mongoose.Schema(
  {
    priority: {
      type: String,
      enum: ["high", "medium", "low"],
      default: "medium",
    },
    title: { type: String, required: true },
    detail: { type: String, required: true },
  },
  { _id: false }
);

const transcriptSegmentSchema = new mongoose.Schema(
  {
    startSec: { type: Number, default: null },
    endSec: { type: Number, default: null },
    speaker: { type: String, default: "Speaker" },
    text: { type: String, required: true },
    suspicious: { type: Boolean, default: false },
    tactic: { type: String, default: "none" },
    explanation: { type: String, default: "" },
  },
  { _id: false }
);

const investigationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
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
    status: {
      type: String,
      enum: ["queued", "analyzing", "completed", "failed"],
      default: "analyzing",
    },
    analysisMode: {
      type: String,
      enum: ["pending", "live", "heuristics_only"],
      default: "pending",
    },
    analysisWarning: {
      type: String,
      default: null,
    },
    aiModel: {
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
    submission: {
      text: { type: String, default: "" },
      url: { type: String, default: "" },
      claim: { type: String, default: "" },
      context: { type: String, default: "" },
      file: {
        originalName: { type: String, default: null },
        mimeType: { type: String, default: null },
        sizeBytes: { type: Number, default: null },
        sha256: { type: String, default: null },
        metadata: { type: mongoose.Schema.Types.Mixed, default: null },
      },
    },
    summary: {
      verdictLabel: { type: String, default: "" },
      headline: { type: String, default: "" },
      explanation: { type: String, default: "" },
    },
    pipelineStages: { type: [pipelineStageSchema], default: [] },
    claims: { type: [claimSchema], default: [] },
    findings: { type: [findingSchema], default: [] },
    sources: { type: [sourceSchema], default: [] },
    unknowns: { type: [String], default: [] },
    nextActions: { type: [actionSchema], default: [] },
    rawSignals: { type: mongoose.Schema.Types.Mixed, default: null },
    voiceData: {
      language: { type: String, default: "auto" },
      detectedLanguage: { type: String, default: null },
      transcriptionMode: {
        type: String,
        enum: ["none", "live", "unavailable"],
        default: "none",
      },
      transcriptionNote: { type: String, default: null },
      transcript: { type: [transcriptSegmentSchema], default: [] },
    },
    graphNodes: { type: [mongoose.Schema.Types.Mixed], default: [] },
    graphEdges: { type: [mongoose.Schema.Types.Mixed], default: [] },
    durationMs: { type: Number, default: null },
    completedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
  }
);

investigationSchema.index({ userId: 1, createdAt: -1 });

export const Investigation = mongoose.model("Investigation", investigationSchema);
