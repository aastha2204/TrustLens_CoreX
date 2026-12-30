import { cn } from "../../lib/cn.js";

const SEGMENTS = [
  { key: "critical", label: "Critical", bar: "bg-risk-critical", dot: "bg-risk-critical" },
  { key: "high", label: "High", bar: "bg-risk-high", dot: "bg-risk-high" },
  { key: "moderate", label: "Moderate", bar: "bg-risk-moderate", dot: "bg-risk-moderate" },
  { key: "low", label: "Low", bar: "bg-risk-low", dot: "bg-risk-low" },
  { key: "info", label: "Info", bar: "bg-ink-subtle", dot: "bg-ink-subtle" },
];

/**
 * Compact horizontal severity distribution built strictly from real finding counts.
 */
export function SeverityBreakdownStrip({ findings = [], className }) {
  if (!findings || findings.length === 0) return null;

  const counts = findings.reduce((acc, f) => {
    const key = f.severity || "info";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const total = findings.length;
  const active = SEGMENTS.filter((s) => (counts[s.key] || 0) > 0);

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex h-2 w-full rounded-full overflow-hidden bg-surface-muted gap-px">
        {active.map((s) => (
          <div
            key={s.key}
            className={s.bar}
            style={{ width: `${(counts[s.key] / total) * 100}%` }}
            title={`${s.label}: ${counts[s.key]}`}
          />
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-ink-muted">
        {active.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className={cn("h-2 w-2 rounded-full", s.dot)} />
            {counts[s.key]} {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

const CLAIM_SEGMENTS = [
  { key: "supported", label: "Supported", dot: "bg-risk-low", text: "text-risk-low" },
  { key: "contradicted", label: "Contradicted", dot: "bg-risk-high", text: "text-risk-high" },
  { key: "suspicious", label: "Suspicious", dot: "bg-risk-critical", text: "text-risk-critical" },
  { key: "unverified", label: "Unverified", dot: "bg-risk-moderate", text: "text-risk-moderate" },
  { key: "insufficient", label: "Insufficient", dot: "bg-ink-subtle", text: "text-ink-muted" },
];

export function ClaimStatusStrip({ claims = [], className }) {
  if (!claims || claims.length === 0) return null;

  const counts = claims.reduce((acc, c) => {
    const key = c.status || "unverified";
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const active = CLAIM_SEGMENTS.filter((s) => (counts[s.key] || 0) > 0);

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      {active.map((s) => (
        <span
          key={s.key}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px]",
            s.text
          )}
        >
          <span className={cn("h-2 w-2 rounded-full", s.dot)} />
          {counts[s.key]} {s.label}
        </span>
      ))}
    </div>
  );
}
