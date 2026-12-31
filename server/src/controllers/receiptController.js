import crypto from "node:crypto";
import mongoose from "mongoose";
import { Investigation } from "../models/Investigation.js";
import { TrustReceipt } from "../models/TrustReceipt.js";
import { isDemoMode } from "../config/db.js";
import {
  createDemoReceiptFromInvestigation,
  deleteDemoReceipt,
  getDemoInvestigation,
  getDemoPublicReceiptByToken,
  getDemoReceipt,
  listDemoReceipts,
  updateDemoReceiptSharing,
} from "../services/demoStore.js";

function buildSnapshotFromInvestigation(inv) {
  const rawText = inv.submission?.text || "";
  const textExcerpt =
    rawText.length > 600 ? `${rawText.slice(0, 600)}…` : rawText;

  return {
    verdictLabel: inv.summary?.verdictLabel || "",
    headline: inv.summary?.headline || inv.title,
    explanation: inv.summary?.explanation || "",
    submissionPreview: {
      url: inv.submission?.url || "",
      textExcerpt,
      claim: inv.submission?.claim || "",
      file: inv.submission?.file?.originalName
        ? {
            originalName: inv.submission.file.originalName,
            mimeType: inv.submission.file.mimeType,
            sizeBytes: inv.submission.file.sizeBytes,
            sha256: inv.submission.file.sha256,
          }
        : { originalName: null, mimeType: null, sizeBytes: null, sha256: null },
    },
    findings: inv.findings || [],
    claims: inv.claims || [],
    sources: inv.sources || [],
    unknowns: inv.unknowns || [],
    nextActions: inv.nextActions || [],
    capturedAt: new Date(),
    investigationCreatedAt: inv.createdAt,
  };
}

export async function createReceipt(req, res, next) {
  try {
    const { investigationId } = req.body || {};
    if (isDemoMode()) {
      const demoInv = getDemoInvestigation(String(investigationId || ""));
      if (!demoInv) {
        return res.status(404).json({ ok: false, error: "Investigation not found." });
      }
      if (demoInv.status !== "completed") {
        return res.status(400).json({
          ok: false,
          error: "Only completed investigations can be saved as a Trust Receipt.",
        });
      }
      const receipt = createDemoReceiptFromInvestigation(demoInv);
      return res.status(201).json({ ok: true, demoMode: true, receipt });
    }

    if (!mongoose.isValidObjectId(investigationId)) {
      return res.status(400).json({ ok: false, error: "Valid investigationId is required." });
    }

    const inv = await Investigation.findOne({
      _id: investigationId,
      userId: req.user._id,
    });
    if (!inv) {
      return res.status(404).json({ ok: false, error: "Investigation not found." });
    }
    if (inv.status !== "completed") {
      return res.status(400).json({
        ok: false,
        error: "Only completed investigations can be saved as a Trust Receipt.",
      });
    }

    const receipt = await TrustReceipt.create({
      userId: req.user._id,
      investigationId: inv._id,
      isPublic: false,
      title: inv.title,
      type: inv.type,
      analysisMode: inv.analysisMode,
      analysisWarning: inv.analysisWarning,
      riskLevel: inv.riskLevel,
      riskScore: inv.riskScore,
      confidenceLevel: inv.confidenceLevel,
      confidenceRationale: inv.confidenceRationale,
      snapshot: buildSnapshotFromInvestigation(inv),
    });

    return res.status(201).json({
      ok: true,
      receipt: receipt.toOwnerJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listReceipts(req, res, next) {
  try {
    if (isDemoMode()) {
      return res.status(200).json({
        ok: true,
        demoMode: true,
        receipts: listDemoReceipts(),
      });
    }

    const items = await TrustReceipt.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      ok: true,
      receipts: items.map((r) => r.toOwnerJSON()),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getReceiptById(req, res, next) {
  try {
    const { id } = req.params;
    if (isDemoMode()) {
      const demoReceipt = getDemoReceipt(id);
      if (!demoReceipt) {
        return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
      }
      return res.status(200).json({ ok: true, demoMode: true, receipt: demoReceipt });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: "Invalid receipt ID." });
    }

    const receipt = await TrustReceipt.findOne({ _id: id, userId: req.user._id });
    if (!receipt) {
      return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
    }

    return res.status(200).json({
      ok: true,
      receipt: receipt.toOwnerJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateReceiptSharing(req, res, next) {
  try {
    const { id } = req.params;
    if (isDemoMode()) {
      const updated = updateDemoReceiptSharing(id, {
        isPublic: req.body?.isPublic,
        rotateToken: req.body?.rotateToken,
      });
      if (!updated) {
        return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
      }
      return res.status(200).json({ ok: true, demoMode: true, receipt: updated });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: "Invalid receipt ID." });
    }

    const receipt = await TrustReceipt.findOne({ _id: id, userId: req.user._id });
    if (!receipt) {
      return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
    }

    if (typeof req.body?.isPublic === "boolean") {
      receipt.isPublic = req.body.isPublic;
    }
    if (req.body?.rotateToken === true) {
      receipt.shareToken = crypto.randomBytes(24).toString("base64url");
    }

    await receipt.save();
    return res.status(200).json({
      ok: true,
      receipt: receipt.toOwnerJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReceipt(req, res, next) {
  try {
    const { id } = req.params;
    if (isDemoMode()) {
      const ok = deleteDemoReceipt(id);
      if (!ok) {
        return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
      }
      return res.status(200).json({ ok: true, demoMode: true, message: "Trust Receipt deleted." });
    }

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ ok: false, error: "Invalid receipt ID." });
    }

    const deleted = await TrustReceipt.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });
    if (!deleted) {
      return res.status(404).json({ ok: false, error: "Trust Receipt not found." });
    }

    return res.status(200).json({ ok: true, message: "Trust Receipt deleted." });
  } catch (err) {
    return next(err);
  }
}

/**
 * Public, unauthenticated read-only endpoint returning a sanitized Trust Receipt snapshot.
 * Exposes ZERO owner/user/email/auth fields.
 */
export async function getPublicReceiptByToken(req, res, next) {
  try {
    const { token } = req.params;
    if (!token || typeof token !== "string" || token.length < 16 || token.length > 128) {
      return res.status(404).json({ ok: false, error: "Shared receipt not found." });
    }

    if (isDemoMode()) {
      const demoPublic = getDemoPublicReceiptByToken(token);
      if (!demoPublic) {
        return res.status(404).json({
          ok: false,
          error: "Shared Trust Receipt not found or sharing has been disabled.",
        });
      }
      return res.status(200).json({ ok: true, demoMode: true, receipt: demoPublic });
    }

    const receipt = await TrustReceipt.findOne({ shareToken: token, isPublic: true });
    if (!receipt) {
      return res.status(404).json({
        ok: false,
        error: "Shared Trust Receipt not found or sharing has been disabled.",
      });
    }

    return res.status(200).json({
      ok: true,
      receipt: receipt.toPublicJSON(),
    });
  } catch (err) {
    return next(err);
  }
}
