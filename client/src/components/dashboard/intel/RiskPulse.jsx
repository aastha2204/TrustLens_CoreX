import { useMemo, useState } from "react";
import { Activity, TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "../../../lib/cn.js";

const RANGES = [
  { key: "7d", label: "7d", ms: 7 * 24 * 60 * 60 * 1000 },
  { key: "30d", label: "30d", ms: 30 * 24 * 60 * 60 * 1000 },
  { key: "all", label: "All", ms: null },
];

export function RiskPulse({ timeline = [], loading = false }) {
  const [range, setRange] = useState("30d");
  const [hoverIdx, setHoverIdx] = useState(null);

  const filtered = useMemo(() => {
    const r = RANGES.find((x) => x.key === range) || RANGES[1];
    const cutoff = r.ms ? Date.now() - r.ms : 0;
    return timeline
      .filter((item) => new Date(item.createdAt).getTime() >= cutoff)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
  }, [timeline, range]);

  const counts = useMemo(() => {
    let dangerous = 0;
    let suspicious = 0;
    let safe = 0;
    filtered.forEach((i) => {
      if (i.riskLevel === "high" || i.riskLevel === "critical") dangerous++;
      else if (i.riskLevel === "moderate") suspicious++;
      else if (i.riskLevel === "low") safe++;
    });
    return { dangerous, suspicious, safe };
  }, [filtered]);

  const points = useMemo(() => {
    const buckets = new Map();
    filtered.forEach((item) => {
      const dateKey = new Date(item.createdAt).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      });
      const score =
        item.riskScore !== null && item.riskScore !== undefined
          ? Number(item.riskScore)
          : item.riskLevel === "critical"
          ? 88
          : item.riskLevel === "high"
          ? 70
          : item.riskLevel === "moderate"
          ? 45
          : item.riskLevel === "low"
          ? 18
          : null;
      if (score === null) return;
      if (!buckets.has(dateKey)) buckets.set(dateKey, { label: dateKey, scores: [], count: 0 });
      const b = buckets.get(dateKey);
      b.scores.push(score);
      b.count++;
    });
    return [...buckets.values()].map((b) => ({
      label: b.label,
      avg: Math.round(b.scores.reduce((s, v) => s + v, 0) / b.scores.length),
      count: b.count,
    }));
  }, [filtered]);

  const insight = useMemo(() => {
    if (points.length < 2) return null;
    const mid = Math.floor(points.length / 2);
    const firstAvg = points.slice(0, mid).reduce((s, p) => s + p.avg, 0) / mid;
    const secondAvg = points.slice(mid).reduce((s, p) => s + p.avg, 0) / (points.length - mid);
    const diff = Math.round(secondAvg - firstAvg);
    if (diff >= 10) return { up: true, text: `Average risk rose by ${diff} pts recently.` };
    if (diff <= -10) return { up: false, text: `Average risk dropped by ${Math.abs(diff)} pts recently.` };
    return { up: false, text: "Risk level has stayed steady across recent checks." };
  }, [points]);

  const W = 380;
  const H = 156;
  const padX = 18;
  const padY = 18;

  const coords = points.map((p, i) => ({
    ...p,
    x: points.length === 1 ? W / 2 : padX + (i / (points.length - 1)) * (W - padX * 2),
    y: padY + (1 - Math.max(0, Math.min(100, p.avg)) / 100) * (H - padY * 2),
  }));

  const linePath = coords.reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
    const prev = coords[i - 1];
    const cx = ((prev.x + c.x) / 2).toFixed(1);
    return `${acc} C ${cx} ${prev.y.toFixed(1)}, ${cx} ${c.y.toFixed(1)}, ${c.x.toFixed(1)} ${c.y.toFixed(1)}`;
  }, "");
  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${H - padY} L ${coords[0].x} ${H - padY} Z`
      : "";

  const hovered = hoverIdx !== null ? coords[hoverIdx] : null;

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] tl-depth-card h-full space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft border border-brand-border text-brand-strong">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink tracking-tight">Risk Pulse</h3>
            <p className="font-mono text-[10px] text-ink-muted uppercase tracking-wider">
              Actual risk trend
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-lg border border-border bg-surface-subtle p-0.5">
          {RANGES.map((r) => (
            <button
              key={r.key}
              type="button"
              onClick={() => {
                setRange(r.key);
                setHoverIdx(null);
              }}
              className={cn(
                "rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                range === r.key
                  ? "bg-surface text-brand-strong border border-border shadow-xs"
                  : "text-ink-muted hover:text-ink border border-transparent"
              )}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Counters */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-risk-high-border bg-risk-high-bg/70 py-2.5 px-2">
          <p className="font-mono text-xl font-semibold text-risk-high tabular-nums">
            {loading ? "—" : counts.dangerous}
          </p>
          <p className="text-[10px] font-mono uppercase text-ink-secondary">Dangerous</p>
        </div>
        <div className="rounded-xl border border-risk-moderate-border bg-risk-moderate-bg/70 py-2.5 px-2">
          <p className="font-mono text-xl font-semibold text-risk-moderate tabular-nums">
            {loading ? "—" : counts.suspicious}
          </p>
          <p className="text-[10px] font-mono uppercase text-ink-secondary">Suspicious</p>
        </div>
        <div className="rounded-xl border border-risk-low-border bg-risk-low-bg/70 py-2.5 px-2">
          <p className="font-mono text-xl font-semibold text-risk-low tabular-nums">
            {loading ? "—" : counts.safe}
          </p>
          <p className="text-[10px] font-mono uppercase text-ink-secondary">Safe</p>
        </div>
      </div>

      {/* Clean Light Line Chart */}
      <div className="relative rounded-xl border border-border bg-surface-subtle/50 p-3">
        {coords.length === 0 ? (
          <div className="h-[156px] flex items-center justify-center text-xs text-ink-muted font-mono text-center px-4">
            No risk data recorded in this period.
          </div>
        ) : (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-[156px] overflow-visible"
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="rp-line-light" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#0F766E" />
                <stop offset="60%" stopColor="#0891B2" />
                <stop offset="100%" stopColor="#B45309" />
              </linearGradient>
              <linearGradient id="rp-area-light" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0F766E" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0F766E" stopOpacity="0" />
              </linearGradient>
            </defs>

            {[25, 50, 75].map((pct) => {
              const gy = padY + (1 - pct / 100) * (H - padY * 2);
              return (
                <line
                  key={pct}
                  x1={padX}
                  x2={W - padX}
                  y1={gy}
                  y2={gy}
                  stroke="#CBD3CF"
                  strokeDasharray="3 4"
                />
              );
            })}

            {areaPath && <path d={areaPath} fill="url(#rp-area-light)" />}
            {coords.length >= 2 && (
              <path
                d={linePath}
                fill="none"
                stroke="url(#rp-line-light)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {coords.map((c, idx) => (
              <g key={c.label}>
                <circle
                  cx={c.x}
                  cy={c.y}
                  r="10"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoverIdx(idx)}
                />
                <circle
                  cx={c.x}
                  cy={c.y}
                  r={hoverIdx === idx ? 5.5 : 3.8}
                  fill="#FFFFFF"
                  stroke="#0F766E"
                  strokeWidth="2.2"
                />
              </g>
            ))}
          </svg>
        )}

        {hovered && (
          <div className="mt-2 flex items-center justify-between rounded-lg border border-brand-border bg-brand-soft px-3 py-1.5 font-mono text-[11px] text-brand-strong">
            <span>{hovered.label}</span>
            <span>
              Avg {hovered.avg}/100 · {hovered.count} scan(s)
            </span>
          </div>
        )}
      </div>

      {/* Insight */}
      <div className="flex items-center gap-2 border-t border-border pt-3 text-xs text-ink-secondary">
        {insight ? (
          <>
            {insight.up ? (
              <TrendingUp className="h-4 w-4 text-risk-high shrink-0" />
            ) : (
              <TrendingDown className="h-4 w-4 text-brand shrink-0" />
            )}
            <span>{insight.text}</span>
          </>
        ) : (
          <span className="text-ink-muted text-[11px]">
            Run checks on multiple days to unlock trend insights.
          </span>
        )}
      </div>
    </div>
  );
}
