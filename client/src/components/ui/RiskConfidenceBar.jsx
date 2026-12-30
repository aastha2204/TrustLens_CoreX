import { cn } from "../../lib/cn.js";
import { Badge } from "./Badge.jsx";

const RISK_META = {
  low: { label: "Low Risk", bar: "bg-risk-low", badge: "low", defaultPct: 18 },
  moderate: { label: "Moderate Risk", bar: "bg-risk-moderate", badge: "moderate", defaultPct: 48 },
  high: { label: "High Risk", bar: "bg-risk-high", badge: "high", defaultPct: 76 },
  critical: { label: "Critical Risk", bar: "bg-risk-critical", badge: "critical", defaultPct: 94 },
  unknown: { label: "Insufficient Evidence", bar: "bg-ink-subtle", badge: "neutral", defaultPct: 0 },
};

const CONFIDENCE_META = {
  insufficient: { label: "Insufficient", pct: 15, bar: "bg-ink-subtle", text: "text-ink-muted" },
  low: { label: "Low Confidence", pct: 35, bar: "bg-risk-moderate", text: "text-risk-moderate" },
  medium: { label: "Medium Confidence", pct: 68, bar: "bg-evidence", text: "text-evidence" },
  high: { label: "High Confidence", pct: 92, bar: "bg-brand", text: "text-brand-strong" },
};

/**
 * Displays Risk Level and Assessment Confidence as two independent scales.
 * TrustLens never collapses uncertainty into a single binary "fake/genuine" label.
 */
export function RiskConfidenceBar({
  riskLevel = "unknown",
  riskScore = null,
  confidenceLevel = "insufficient",
  confidenceScore = null,
  evidenceCounts = null,
  note = null,
  className,
}) {
  const risk = RISK_META[riskLevel] || RISK_META.unknown;
  const confidence = CONFIDENCE_META[confidenceLevel] || CONFIDENCE_META.insufficient;

  const riskPct =
    riskScore !== null && riskScore !== undefined
      ? Math.max(0, Math.min(100, Number(riskScore)))
      : risk.defaultPct;

  const confPct =
    confidenceScore !== null && confidenceScore !== undefined
      ? Math.max(0, Math.min(100, Number(confidenceScore)))
      : confidence.pct;

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface p-4 sm:p-5 space-y-4",
        className
      )}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
        {/* Risk Level */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Risk Level
            </span>
            <Badge variant={risk.badge} size="xs" dot mono={riskScore !== null}>
              {risk.label}
              {riskScore !== null && riskScore !== undefined ? ` · ${riskScore}` : ""}
            </Badge>
          </div>
          <div
            className="h-2 w-full rounded-full bg-surface-muted overflow-hidden"
            role="meter"
            aria-label="Risk level"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={riskPct}
          >
            <div
              className={cn("h-full rounded-full transition-[width] duration-500", risk.bar)}
              style={{ width: `${riskPct}%` }}
            />
          </div>
          <p className="text-[11px] text-ink-muted">
            How risky this looks if you act on it.
          </p>
        </div>

        {/* Assessment Confidence */}
        <div className="space-y-2 sm:border-l sm:border-border sm:pl-6">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
              Confidence
            </span>
            <span className={cn("font-mono text-[11px] font-semibold", confidence.text)}>
              {confidence.label}
              {confidenceScore !== null && confidenceScore !== undefined
                ? ` · ${confidenceScore}%`
                : ""}
            </span>
          </div>
          <div
            className="h-2 w-full rounded-full bg-surface-muted overflow-hidden"
            role="meter"
            aria-label="Assessment confidence"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={confPct}
          >
            <div
              className={cn("h-full rounded-full transition-[width] duration-500", confidence.bar)}
              style={{ width: `${confPct}%` }}
            />
          </div>
          <p className="text-[11px] text-ink-muted">
            How much evidence we actually had to check.
          </p>
        </div>
      </div>

      {(evidenceCounts || note) && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
          {evidenceCounts && (
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="observed"
                size="xs"
                dot
                mono
                title="Signals spotted directly in what you submitted"
              >
                {evidenceCounts.observed ?? 0} Observed
              </Badge>
              <Badge
                variant="external"
                size="xs"
                dot
                mono
                title="Data fetched from an actual external URL probe"
              >
                {evidenceCounts.external ?? 0} External
              </Badge>
              <Badge
                variant="inference"
                size="xs"
                dot
                mono
                title="Reasoning generated by AI from available clues"
              >
                {evidenceCounts.inference ?? 0} AI
              </Badge>
            </div>
          )}
          {note && <span className="text-[11px] text-ink-muted">{note}</span>}
        </div>
      )}
    </div>
  );
}
