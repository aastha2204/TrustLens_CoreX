import { cn } from "../../lib/cn.js";

const LEVEL_CONFIG = {
  low: {
    label: "Low Risk",
    stroke: "#15803D",
    track: "#DCFCE7",
    text: "text-risk-low",
  },
  moderate: {
    label: "Moderate Risk",
    stroke: "#B45309",
    track: "#FEF3C7",
    text: "text-risk-moderate",
  },
  high: {
    label: "High Risk",
    stroke: "#B91C1C",
    track: "#FEE2E2",
    text: "text-risk-high",
  },
  critical: {
    label: "Critical Risk",
    stroke: "#881337",
    track: "#FFE4E6",
    text: "text-risk-critical",
  },
  insufficient: {
    label: "Insufficient Data",
    stroke: "#94A3B8",
    track: "#E2E8F0",
    text: "text-ink-muted",
  },
};

function inferLevel(score, explicitLevel) {
  if (explicitLevel && LEVEL_CONFIG[explicitLevel]) return explicitLevel;
  if (score === null || score === undefined || Number.isNaN(Number(score))) {
    return "insufficient";
  }
  const n = Number(score);
  if (n >= 80) return "critical";
  if (n >= 60) return "high";
  if (n >= 30) return "moderate";
  return "low";
}

export function Gauge({
  score = null,
  level = null,
  label = null,
  caption = "Risk Index",
  size = 128,
  strokeWidth = 9,
  showScaleHint = false,
  className,
}) {
  const resolvedLevel = inferLevel(score, level);
  const cfg = LEVEL_CONFIG[resolvedLevel];
  const hasNumericScore =
    score !== null && score !== undefined && !Number.isNaN(Number(score));
  const clamped = hasNumericScore ? Math.max(0, Math.min(100, Math.round(Number(score)))) : 0;

  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = hasNumericScore
    ? circumference - (clamped / 100) * circumference
    : circumference;

  const displayLabel = label || cfg.label;

  return (
    <div
      className={cn("inline-flex flex-col items-center gap-2", className)}
      role="img"
      aria-label={
        hasNumericScore
          ? `${displayLabel}: ${clamped} out of 100`
          : `${displayLabel}: score unavailable`
      }
    >
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={cfg.track}
            strokeWidth={strokeWidth}
          />
          {hasNumericScore ? (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={cfg.stroke}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          ) : (
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={cfg.stroke}
              strokeWidth={strokeWidth}
              strokeDasharray="6 6"
            />
          )}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {hasNumericScore ? (
            <div className="flex items-baseline gap-0.5 tabular-nums">
              <span className="font-mono text-3xl font-semibold tracking-tight text-ink">
                {clamped}
              </span>
              <span className="font-mono text-xs text-ink-subtle">/100</span>
            </div>
          ) : (
            <span className="font-mono text-xl font-medium text-ink-subtle">--</span>
          )}
          <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mt-0.5">
            {caption}
          </span>
        </div>
      </div>

      <div className="flex flex-col items-center gap-0.5 text-center">
        <span className={cn("text-xs font-semibold tracking-tight", cfg.text)}>
          {displayLabel}
        </span>
        {showScaleHint && hasNumericScore && (
          <span className="font-mono text-[10px] text-ink-subtle">
            0 low · 100 critical
          </span>
        )}
      </div>
    </div>
  );
}
