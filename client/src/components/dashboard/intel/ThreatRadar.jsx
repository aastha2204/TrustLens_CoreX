import { lazy, Suspense, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Radar, X } from "lucide-react";
import { cn } from "../../../lib/cn.js";

const CyberEcosystem3D = lazy(() => import("../../three/CyberEcosystem3D.jsx"));

const WINDOWS = [
  { key: "24h", label: "24h", ms: 24 * 60 * 60 * 1000 },
  { key: "7d", label: "7d", ms: 7 * 24 * 60 * 60 * 1000 },
  { key: "30d", label: "30d", ms: 30 * 24 * 60 * 60 * 1000 },
];

const RISK_STYLE = {
  critical: { dot: "bg-rose-500", ring: "border-rose-400", text: "text-rose-300", label: "Critical", dist: 0.28 },
  high: { dot: "bg-red-500", ring: "border-red-400", text: "text-red-300", label: "High", dist: 0.42 },
  moderate: { dot: "bg-amber-400", ring: "border-amber-300", text: "text-amber-300", label: "Moderate", dist: 0.64 },
  low: { dot: "bg-emerald-400", ring: "border-emerald-300", text: "text-emerald-300", label: "Low", dist: 0.82 },
  unknown: { dot: "bg-slate-400", ring: "border-slate-300", text: "text-slate-300", label: "Unverified", dist: 0.72 },
};

function stableAngle(id) {
  let hash = 0;
  const s = String(id || "");
  for (let i = 0; i < s.length; i++) {
    hash = (hash * 31 + s.charCodeAt(i)) % 360;
  }
  return (hash * Math.PI) / 180;
}

export function ThreatRadar({ timeline = [], loading = false }) {
  const [windowKey, setWindowKey] = useState("30d");
  const [selected, setSelected] = useState(null);
  const [viewMode, setViewMode] = useState("3d");

  const filtered = useMemo(() => {
    const win = WINDOWS.find((w) => w.key === windowKey) || WINDOWS[2];
    const cutoff = Date.now() - win.ms;
    return timeline
      .filter((item) => new Date(item.createdAt).getTime() >= cutoff)
      .slice(0, 24);
  }, [timeline, windowKey]);

  const blips = useMemo(() => {
    return filtered.map((item, idx) => {
      const style = RISK_STYLE[item.riskLevel] || RISK_STYLE.unknown;
      const angle = stableAngle(item.id) + idx * 0.23;
      const r = style.dist * 46;
      return {
        ...item,
        style,
        left: 50 + Math.cos(angle) * r,
        top: 50 + Math.sin(angle) * r,
      };
    });
  }, [filtered]);

  return (
    <div className="relative flex flex-col justify-between w-full h-full py-2 px-1 space-y-4">
      {/* Header & Time Filter (no outer rectangular box/card) */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-soft border border-brand-border text-brand-strong">
            <Radar className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink tracking-tight">
              Threat Radar
            </h3>
            <p className="font-mono text-[10px] text-ink-muted uppercase tracking-wider">
              {loading ? "Syncing..." : `${filtered.length} scan(s) in last ${windowKey}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-full border border-border bg-surface/90 p-0.5 shadow-xs">
            {["3d", "2d"].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                aria-label={`Switch radar to ${m.toUpperCase()} view`}
                className={cn(
                  "rounded-full px-2 py-1 font-mono text-[10px] font-semibold uppercase transition-colors",
                  viewMode === m ? "bg-ink text-white" : "text-ink-muted hover:text-ink"
                )}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-full border border-border bg-surface/90 p-0.5 shadow-xs">
            {WINDOWS.map((w) => (
              <button
                key={w.key}
                type="button"
                onClick={() => {
                  setWindowKey(w.key);
                  setSelected(null);
                }}
                className={cn(
                  "rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors",
                  windowKey === w.key
                    ? "bg-brand text-white shadow-xs"
                    : "text-ink-muted hover:text-ink"
                )}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prominent Floating Circular 3D Threat Radar + Connected Ecosystem */}
      <div className="relative mx-auto my-auto w-full max-w-[368px] aspect-square flex items-center justify-center">
        {/* Soft pulsing cyan/teal outer aura strictly around the circle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-teal-400/28 via-cyan-300/18 to-emerald-400/24 blur-xl animate-radar-aura"
        />

        {/* Delicate outer compass ring on the canvas */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-full border border-teal-500/30 border-dashed"
        />

        <div className="relative w-full h-full rounded-full border-2 border-teal-400/70 tl-spatial-void overflow-hidden shadow-[0_0_44px_-6px_rgba(20,184,166,0.5),0_22px_46px_-16px_rgba(15,23,42,0.6)]">
          {/* 2D CSS radar fallback */}
          {viewMode === "2d" ? (
            <>
              <div className="absolute inset-[14%] rounded-full border border-teal-400/25" />
              <div className="absolute inset-[30%] rounded-full border border-teal-400/25" />
              <div className="absolute inset-[46%] rounded-full border border-teal-400/30" />
              <div className="absolute inset-y-0 left-1/2 w-px bg-teal-400/20" />
              <div className="absolute inset-x-0 top-1/2 h-px bg-teal-400/20" />
              <div
                className="absolute inset-0 rounded-full animate-radar-sweep pointer-events-none"
                style={{
                  background:
                    "conic-gradient(from 0deg, transparent 0deg, transparent 275deg, rgba(20,184,166,0.08) 310deg, rgba(34,211,238,0.28) 350deg, rgba(103,232,249,0.72) 359deg, transparent 360deg)",
                }}
              >
                <div className="absolute top-0 left-1/2 h-1/2 w-[1.5px] -translate-x-1/2 bg-gradient-to-b from-cyan-200 via-cyan-300/80 to-transparent shadow-[0_0_8px_rgba(34,211,238,0.9)]" />
              </div>
              <span
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full border border-cyan-300/60 animate-radar-ping pointer-events-none"
              />
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 rounded-full bg-cyan-300 shadow-[0_0_12px_rgba(34,211,238,0.95)]" />
              {blips.map((blip) => {
                const isSelected = selected?.id === blip.id;
                const isAlert = blip.riskLevel === "critical" || blip.riskLevel === "high";
                return (
                  <button
                    key={blip.id}
                    type="button"
                    onClick={() => setSelected(isSelected ? null : blip)}
                    style={{ left: `${blip.left}%`, top: `${blip.top}%` }}
                    aria-label={`${blip.title} (${blip.style.label} risk)`}
                    className="group absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center z-10 cursor-pointer"
                  >
                    {isAlert && (
                      <span className={cn("absolute h-4 w-4 rounded-full border animate-radar-ping", blip.style.ring)} />
                    )}
                    <span
                      className={cn(
                        "relative h-3 w-3 rounded-full border border-white/80 transition-transform",
                        blip.style.dot,
                        isSelected ? "scale-150 ring-2 ring-cyan-300" : "group-hover:scale-125"
                      )}
                    />
                  </button>
                );
              })}
            </>
          ) : (
            <Suspense
              fallback={
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-10 w-10 rounded-full border-2 border-cyan-300 border-t-transparent animate-spin" />
                </div>
              }
            >
              <CyberEcosystem3D
                items={filtered}
                selectedId={selected?.id || null}
                onSelect={(item) => {
                  if (!item) {
                    setSelected(null);
                    return;
                  }
                  const style = RISK_STYLE[item.riskLevel] || RISK_STYLE.unknown;
                  setSelected({ ...item, style });
                }}
                fallback={
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="h-24 w-24 rounded-full border border-teal-400/50 animate-radar-sweep" />
                  </div>
                }
              />
            </Suspense>
          )}

          {!loading && blips.length === 0 && (
            <div className="absolute inset-x-0 bottom-6 flex items-center justify-center px-6 pointer-events-none z-10">
              <span className="rounded-full tl-glass-dark px-3 py-1 font-mono text-[10px] text-teal-100 text-center">
                No scans in last {windowKey}
              </span>
            </div>
          )}
        </div>

        {selected && (
          <div className="absolute bottom-2 left-2 right-2 z-20 rounded-xl border border-teal-500/35 bg-[#0F172A]/95 p-3 shadow-xl backdrop-blur-md space-y-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className={cn("font-mono text-[10px] uppercase tracking-wider font-semibold", selected.style.text)}>
                  {selected.type} · {selected.style.label} risk
                </p>
                <p className="truncate text-xs font-semibold text-white">
                  {selected.verdictLabel || selected.title}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close detail"
                className="text-slate-400 hover:text-white shrink-0"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
              <span>{new Date(selected.createdAt).toLocaleDateString()}</span>
              <Link
                to={`/investigations/${selected.id}`}
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-semibold"
              >
                Open Report
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Legend (clean, directly on canvas) */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-mono text-[10.5px] text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-rose-500" />
          High / Critical
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          Moderate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Low
        </span>
        <span className="text-ink-subtle">· Click dot to inspect</span>
      </div>
    </div>
  );
}
