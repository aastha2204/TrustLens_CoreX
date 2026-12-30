import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Info, Minus, Plus, RotateCcw, X } from "lucide-react";

/**
 * Interactive vector map of India with real zoom, click-drag pan, wheel zoom, reset,
 * interactive region selection, and functional filter wiring for future verified geo feeds.
 *
 * DATA INTEGRITY: No verified geographic threat feed is connected yet, so `hotspots`
 * defaults to [] and TrustLens never plots fake pins or guesses user locations.
 */
const INDIA_MAINLAND =
  "M164 16 L176 14 L188 20 L196 30 L190 42 L198 52 L208 58 L206 72 L222 86 L246 96 L268 100 L278 96 L286 100 L282 112 L298 112 L314 102 L328 98 L342 104 L344 116 L332 126 L326 140 L318 152 L310 144 L304 128 L292 128 L280 124 L272 136 L266 156 L260 172 L248 182 L236 196 L220 212 L206 232 L192 258 L184 286 L178 312 L166 338 L156 320 L144 294 L132 268 L122 242 L114 214 L106 196 L92 194 L78 190 L68 176 L76 168 L84 166 L74 156 L82 146 L96 142 L104 128 L108 112 L120 96 L134 78 L142 62 L152 46 L154 28 Z";

const ANDAMAN = "M286 254 L291 268 L290 282 L285 288 L283 272 Z M292 296 L296 308 L293 314 L289 302 Z";
const LAKSHADWEEP = "M114 288 L118 295 L114 301 L111 294 Z";

const REGIONS = [
  { id: "north", name: "North India", states: "Delhi NCR, UP, Punjab, Haryana, Rajasthan, J&K", x: 168, y: 88 },
  { id: "west", name: "West India", states: "Maharashtra, Gujarat, Goa", x: 120, y: 184 },
  { id: "central", name: "Central India", states: "Madhya Pradesh, Chhattisgarh", x: 178, y: 168 },
  { id: "east", name: "East India", states: "West Bengal, Bihar, Odisha, Jharkhand", x: 242, y: 156 },
  { id: "northeast", name: "Northeast India", states: "Assam, Meghalaya, Tripura, Manipur & NE", x: 312, y: 120 },
  { id: "south", name: "South India", states: "Karnataka, Tamil Nadu, Telangana, AP, Kerala", x: 168, y: 266 },
];

export function RecentThreatMap({ hotspots = [], loading = false, error = null }) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [scamFilter, setScamFilter] = useState("all");
  const [timeFilter, setTimeFilter] = useState("30d");
  const [selectedRegion, setSelectedRegion] = useState(null);
  const viewportRef = useRef(null);
  const svgRef = useRef(null);
  const dragRef = useRef({ active: false, moved: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheelNative = (e) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.15 : 0.15;
      setZoom((z) => Math.max(0.85, Math.min(2.6, Number((z + delta).toFixed(2)))));
    };
    el.addEventListener("wheel", onWheelNative, { passive: false });
    return () => el.removeEventListener("wheel", onWheelNative);
  }, []);

  const filteredHotspots = useMemo(() => {
    const msMap = { "24h": 86400000, "7d": 7 * 86400000, "30d": 30 * 86400000 };
    const cutoff = Date.now() - (msMap[timeFilter] || msMap["30d"]);
    return hotspots.filter((h) => {
      const typeOk = scamFilter === "all" || h.category === scamFilter;
      const timeOk = !h.updatedAt || new Date(h.updatedAt).getTime() >= cutoff;
      return typeOk && timeOk;
    });
  }, [hotspots, scamFilter, timeFilter]);

  const onPointerDown = (e) => {
    if (e.target.closest("[data-map-btn]") && !e.target.closest("[data-map-region]")) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    const dxPx = e.clientX - dragRef.current.startX;
    const dyPx = e.clientY - dragRef.current.startY;
    if (Math.hypot(dxPx, dyPx) > 4) {
      dragRef.current.moved = true;
    }
    const rect = svgRef.current?.getBoundingClientRect();
    const scale = rect && rect.height > 0 ? 370 / rect.height : 1;
    setPan({
      x: dragRef.current.origX + dxPx * scale,
      y: dragRef.current.origY + dyPx * scale,
    });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSelectedRegion(null);
  };

  const selectedHotspots = selectedRegion
    ? filteredHotspots.filter((h) => h.regionId === selectedRegion.id)
    : [];

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] h-full space-y-3">
      {/* Header & Working Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft border border-brand-border text-brand-strong">
            <Globe2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-ink tracking-tight">
              Recent Threat Map
            </h3>
            <p className="font-mono text-[10px] text-ink-muted uppercase tracking-wider">
              India · {filteredHotspots.length} verified hotspot(s)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            aria-label="Filter threat map by scam type"
            value={scamFilter}
            onChange={(e) => setScamFilter(e.target.value)}
            className="rounded-lg border border-border-strong bg-surface-subtle px-2.5 py-1 font-mono text-[10.5px] text-ink focus:outline-none focus:border-brand"
          >
            <option value="all">All scams</option>
            <option value="upi">UPI Fraud</option>
            <option value="kyc">Bank KYC</option>
            <option value="arrest">Digital Arrest</option>
            <option value="job">Fake Jobs</option>
          </select>
          <select
            aria-label="Filter threat map by time period"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="rounded-lg border border-border-strong bg-surface-subtle px-2.5 py-1 font-mono text-[10.5px] text-ink focus:outline-none focus:border-brand"
          >
            <option value="24h">24h</option>
            <option value="7d">7d</option>
            <option value="30d">30d</option>
          </select>
        </div>
      </div>

      {/* Interactive Dark Map Viewport ONLY (high contrast for India map) */}
      <div
        ref={viewportRef}
        className="relative rounded-xl border border-teal-500/35 tl-spatial-void overflow-hidden h-[290px] w-full cursor-grab active:cursor-grabbing select-none touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <div
          className="absolute inset-0 opacity-20 pointer-events-none"
          style={{
            backgroundImage:
              "linear-gradient(to right, rgba(34,211,238,0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.18) 1px, transparent 1px)",
            backgroundSize: "26px 26px",
          }}
        />

        {/* Zoom / Reset Controls */}
        <div className="absolute top-2.5 right-2.5 z-20 flex flex-col gap-1 rounded-lg border border-white/15 bg-[#0B1628]/90 p-1">
          <button
            type="button"
            data-map-btn="zoom-in"
            aria-label="Zoom in map"
            onClick={() => setZoom((z) => Math.min(2.6, Number((z + 0.25).toFixed(2))))}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-200 hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-map-btn="zoom-out"
            aria-label="Zoom out map"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-200 hover:bg-white/10"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            data-map-btn="reset"
            aria-label="Reset map view"
            onClick={resetView}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-200 hover:bg-white/10"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        {/* Zoom readout */}
        <div className="absolute top-2.5 left-2.5 z-20 pointer-events-none rounded-md border border-white/10 bg-[#0B1628]/85 px-2 py-0.5 font-mono text-[10px] text-teal-200">
          {Math.round(zoom * 100)}% · Drag to pan
        </div>

        {/* SVG India Map */}
        <svg
          ref={svgRef}
          viewBox="0 0 380 370"
          className="w-full h-full block"
          role="img"
          aria-label="Interactive map of India"
        >
          <defs>
            <linearGradient id="india-map-fill" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#0891B2" stopOpacity="0.16" />
            </linearGradient>
          </defs>

          <g
            transform={`translate(${pan.x + (380 * (1 - zoom)) / 2}, ${
              pan.y + (370 * (1 - zoom)) / 2
            }) scale(${zoom})`}
          >
            <path
              d={INDIA_MAINLAND}
              fill="url(#india-map-fill)"
              stroke="#22D3EE"
              strokeWidth="1.5"
              strokeOpacity="0.78"
              strokeLinejoin="round"
            />
            <path
              d={ANDAMAN}
              fill="url(#india-map-fill)"
              stroke="#22D3EE"
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />
            <path
              d={LAKSHADWEEP}
              fill="url(#india-map-fill)"
              stroke="#22D3EE"
              strokeWidth="1.1"
              strokeOpacity="0.65"
            />

            {/* Interactive regional selector nodes (neutral awaiting feed, never fake hotspots) */}
            {REGIONS.map((reg) => {
              const isSelected = selectedRegion?.id === reg.id;
              const regionCount = filteredHotspots.filter((h) => h.regionId === reg.id).length;
              return (
                <g
                  key={reg.id}
                  data-map-btn={`region-${reg.id}`}
                  data-map-region="true"
                  transform={`translate(${reg.x}, ${reg.y})`}
                  className="cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (dragRef.current.moved) return;
                    setSelectedRegion(isSelected ? null : reg);
                  }}
                >
                  <circle r="16" fill="transparent" />
                  <circle
                    r={isSelected ? 8 : 5.5}
                    fill={regionCount > 0 ? "#F43F5E" : isSelected ? "#22D3EE" : "#0F172A"}
                    stroke={regionCount > 0 ? "#FECDD3" : "#5EEAD4"}
                    strokeWidth="1.8"
                  />
                  <text
                    y="16"
                    textAnchor="middle"
                    fill={isSelected ? "#E2E8F0" : "#CBD5E1"}
                    fontSize="8.5"
                    fontFamily="JetBrains Mono, monospace"
                    fontWeight="600"
                  >
                    {reg.id.toUpperCase()}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Status / Selected Region / Honest Empty-State Bar (below viewport so no marker is ever occluded) */}
      {loading ? (
        <div className="rounded-xl border border-border bg-surface-subtle px-3 py-2 text-[11px] font-mono text-ink-muted">
          Loading regional intelligence...
        </div>
      ) : error ? (
        <div className="rounded-xl border border-risk-high-border bg-risk-high-bg px-3 py-2 text-[11px] text-risk-high">
          {error}
        </div>
      ) : selectedRegion ? (
        <div className="flex items-start justify-between gap-2 rounded-xl border border-brand-border bg-brand-soft px-3.5 py-2.5">
          <div className="space-y-0.5 text-[11px]">
            <p className="font-semibold text-ink">
              {selectedRegion.name}{" "}
              <span className="font-mono text-brand-strong font-normal">
                ({selectedRegion.states})
              </span>
            </p>
            <p className="text-ink-secondary">
              {selectedHotspots.length > 0
                ? `${selectedHotspots.length} verified report(s) for ${scamFilter === "all" ? "all scams" : scamFilter.toUpperCase()} (${timeFilter}).`
                : `No verified ${scamFilter === "all" ? "regional" : scamFilter.toUpperCase()} threat feed connected yet.`}
            </p>
          </div>
          <button
            type="button"
            data-map-btn="close-region"
            aria-label="Close region info"
            onClick={() => setSelectedRegion(null)}
            className="text-ink-muted hover:text-ink shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : filteredHotspots.length === 0 ? (
        <div className="flex items-start gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2">
          <Info className="h-3.5 w-3.5 text-brand shrink-0 mt-0.5" />
          <p className="text-[11px] text-ink-secondary leading-snug">
            <strong className="text-ink">Regional threat feed not connected yet.</strong> Click any region above to inspect — no fabricated hotspots are shown.
          </p>
        </div>
      ) : null}

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 font-mono text-[10px] text-ink-muted">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0F172A] border border-teal-400" />
            Region (no feed yet)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            Verified hotspot
          </span>
        </div>
        <span className="text-ink-subtle">
          {scamFilter === "all" ? "All scams" : scamFilter.toUpperCase()} · {timeFilter}
        </span>
      </div>
    </div>
  );
}
