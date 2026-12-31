import { Investigation } from "../models/Investigation.js";
import { TrustReceipt } from "../models/TrustReceipt.js";
import { isDemoMode } from "../config/db.js";
import { getDemoDashboardSummary } from "../services/demoStore.js";


export async function getDashboardSummary(req, res, next) {
  try {
    if (isDemoMode()) {
      return res.status(200).json(getDemoDashboardSummary());
    }

    const userId = req.user._id;

    const [total, suspicious, unverified, receiptCount, recent, timelineRaw, recentReceipts] =
      await Promise.all([
        Investigation.countDocuments({ userId }),
        Investigation.countDocuments({
          userId,
          riskLevel: { $in: ["high", "critical"] },
        }),
        Investigation.countDocuments({
          userId,
          riskLevel: { $in: ["unknown", "moderate"] },
        }),
        TrustReceipt.countDocuments({ userId }),
        Investigation.find({ userId })
          .sort({ createdAt: -1 })
          .limit(5)
          .select("title type riskLevel confidenceLevel status createdAt")
          .lean(),
        Investigation.find({ userId })
          .sort({ createdAt: -1 })
          .limit(100)
          .select("title type riskLevel riskScore confidenceLevel status summary.verdictLabel createdAt")
          .lean(),
        TrustReceipt.find({ userId })
          .sort({ createdAt: -1 })
          .limit(3)
          .select("title type riskLevel isPublic createdAt")
          .lean(),
      ]);

    return res.status(200).json({
      ok: true,
      stats: {
        total,
        suspicious,
        unverified,
        savedReceipts: receiptCount,
      },
      recentInvestigations: recent.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        type: item.type,
        riskLevel: item.riskLevel,
        confidenceLevel: item.confidenceLevel,
        status: item.status,
        createdAt: item.createdAt,
      })),
      timeline: timelineRaw.map((item) => ({
        id: item._id.toString(),
        title: item.title,
        type: item.type,
        riskLevel: item.riskLevel,
        riskScore: item.riskScore ?? null,
        confidenceLevel: item.confidenceLevel,
        status: item.status,
        verdictLabel: item.summary?.verdictLabel || "",
        createdAt: item.createdAt,
      })),
      recentReceipts: recentReceipts.map((r) => ({
        id: r._id.toString(),
        title: r.title,
        type: r.type,
        riskLevel: r.riskLevel,
        isPublic: Boolean(r.isPublic),
        createdAt: r.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}
