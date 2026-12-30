import { useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, Tag } from "lucide-react";
import { cn } from "../../lib/cn.js";

const KIND_STYLE = {
  submission: { label: "Submission", fill: "#0F172A", stroke: "#0F172A", text: "#FFFFFF", sub: "#5EEAD4", dot: "bg-ink" },
  domain: { label: "URL / Domain", fill: "#EFF6FF", stroke: "#1D4ED8", text: "#1E3A8A", sub: "#1D4ED8", dot: "bg-evidence" },
  source: { label: "External", fill: "#ECFDF8", stroke: "#0F766E", text: "#134E4A", sub: "#0F766E", dot: "bg-brand" },
  claim: { label: "Claim", fill: "#FFFBEB", stroke: "#B45309", text: "#78350F", sub: "#B45309", dot: "bg-risk-moderate" },
  signal: { label: "Signal", fill: "#FEF2F2", stroke: "#B91C1C", text: "#7F1D1D", sub: "#B91C1C", dot: "bg-risk-high" },
  entity: { label: "Entity", fill: "#F5F3FF", stroke: "#6D28D9", text: "#4C1D95", sub: "#6D28D9", dot: "bg-inference" },
};

const EDGE_LABELS = {
  contains_link: "links to",
  mentions_contact: "mentions",
  makes_claim: "claims",
  observed_signal: "observed",
  inferred_signal: "AI inferred",
  probed_source: "probed",
};

const CANVAS_W = 860;
const CANVAS_H = 540;
const CX = CANVAS_W / 2;
const CY = CANVAS_H / 2;

function NodeIcon({ kind, color }) {
  // Crisp minimal 12x12 SVG icons drawn inline (zero external library overhead)
  switch (kind) {
    case "submission":
      return (
        <g stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 1L1.5 2.8V6C1.5 8.6 3.5 10.7 6 11.4C8.5 10.7 10.5 8.6 10.5 6V2.8L6 1Z" />
        </g>
      );
    case "domain":
      return (
        <g stroke={color} strokeWidth="1.4" fill="none">
          <circle cx="6" cy="6" r="4.5" />
          <path d="M1.5 6H10.5M6 1.5C7.3 3 7.3 9 6 10.5M6 1.5C4.7 3 4.7 9 6 10.5" />
        </g>
      );
    case "source":
      return (
        <g stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6" cy="6" r="4.5" />
          <path d="M4 6.2L5.4 7.6L8.2 4.6" />
        </g>
      );
    case "claim":
      return (
        <g stroke={color} strokeWidth="1.5" fill="none" strokeLinecap="round">
          <path d="M2 3.2H10M2 6H8.5M2 8.8H6.5" />
        </g>
      );
    case "signal":
      return (
        <g stroke={color} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 1.6L10.8 10H1.2L6 1.6Z" />
          <path d="M6 4.8V7.1M6 8.6V8.7" />
        </g>
      );
    default:
      return (
        <g stroke={color} strokeWidth="1.4" fill="none">
          <circle cx="6" cy="6" r="2.2" />
          <circle cx="6" cy="6" r="4.5" strokeDasharray="2 2" />
        </g>
      );
  }
}

function computeLayout(nodes) {
  const positioned = new Map();
  const centerNode = nodes.find((n) => n.kind === "submission") || nodes[0];
  if (centerNode) {
    positioned.set(centerNode.id, { ...centerNode, x: CX, y: CY });
  }

  const others = nodes.filter((n) => n.id !== centerNode?.id);
  const count = others.length;
  if (count === 0) return positioned;

  const categoryOrder = { domain: 0, source: 1, claim: 2, signal: 3, entity: 4 };
  const sorted = [...others].sort(
    (a, b) => (categoryOrder[a.kind] ?? 9) - (categoryOrder[b.kind] ?? 9)
  );

  sorted.forEach((node, idx) => {
    const angle = (idx / count) * Math.PI * 2 - Math.PI / 2;
    const rx = count > 8 ? 315 : 275;
    const ry = count > 8 ? 205 : 185;
    const jitter = count > 10 && idx % 2 === 1 ? 0.85 : 1;
    positioned.set(node.id, {
      ...node,
      x: CX + Math.cos(angle) * rx * jitter,
      y: CY + Math.sin(angle) * ry * jitter,
    });
  });

  return positioned;
}

function truncate(str, max = 20) {
  const s = String(str || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function TrustGraphCanvas({
  nodes = [],
  edges = [],
  selectedId = null,
  onSelectNode,
  visibleKinds,
  showEdgeLabels = true,
  onToggleEdgeLabels,
}) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const filteredNodes = useMemo(
    () => nodes.filter((n) => visibleKinds.has(n.kind)),
    [nodes, visibleKinds]
  );

  const visibleIdSet = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const filteredEdges = useMemo(
    () => edges.filter((e) => visibleIdSet.has(e.from) && visibleIdSet.has(e.to)),
    [edges, visibleIdSet]
  );

  const positioned = useMemo(() => computeLayout(filteredNodes), [filteredNodes]);

  const connectedIds = useMemo(() => {
    if (!selectedId) return null;
    const set = new Set([selectedId]);
    filteredEdges.forEach((e) => {
      if (e.from === selectedId) set.add(e.to);
      if (e.to === selectedId) set.add(e.from);
    });
    return set;
  }, [selectedId, filteredEdges]);

  const onPointerDown = (e) => {
    if (e.target.closest("[data-node]")) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const onPointerMove = (e) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.origX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.origY + (e.clientY - dragRef.current.startY),
    });
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="relative rounded-2xl border border-border bg-surface overflow-hidden shadow-[var(--shadow-card)]">
      {/* Toolbar */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 rounded-xl border border-border bg-surface/95 p-1 shadow-[var(--shadow-card)] backdrop-blur-sm">
        <button
          type="button"
          onClick={onToggleEdgeLabels}
          title="Toggle relationship labels"
          className={cn(
            "inline-flex h-7 items-center gap-1 rounded-lg px-2 text-[11px] font-medium transition-colors",
            showEdgeLabels
              ? "bg-ink text-white"
              : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
          )}
        >
          <Tag className="h-3 w-3" />
          <span className="hidden sm:inline">Labels</span>
        </button>
        <span className="h-4 w-px bg-border mx-0.5" />
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
          aria-label="Zoom out"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle hover:text-ink"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <span className="font-mono text-[11px] text-ink-muted min-w-[38px] text-center">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))}
          aria-label="Zoom in"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={resetView}
          aria-label="Reset zoom and pan"
          title="Reset view"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-secondary hover:bg-surface-subtle hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Subtle top-left helper badge */}
      <div className="absolute top-3 left-3 z-10 pointer-events-none hidden sm:inline-flex items-center gap-1.5 rounded-full border border-border bg-surface/90 px-2.5 py-1 font-mono text-[10px] text-ink-muted backdrop-blur-sm">
        Click any node to highlight connections
      </div>

      {/* Interactive SVG Canvas */}
      <div
        className="w-full h-[460px] sm:h-[520px] bg-subtle-mesh cursor-grab active:cursor-grabbing select-none touch-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
      >
        <svg
          viewBox={`0 0 ${CANVAS_W} ${CANVAS_H}`}
          className="w-full h-full"
          role="img"
          aria-label="Interactive Trust Graph showing real relationships between the submission, domains, claims, signals, and sources"
        >
          <defs>
            <pattern id="tg-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="1" fill="#CBD3CF" opacity="0.55" />
            </pattern>
            <filter id="node-shadow" x="-15%" y="-15%" width="130%" height="140%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.06" />
            </filter>
          </defs>
          <rect width={CANVAS_W} height={CANVAS_H} fill="url(#tg-dots)" />

          <g
            transform={`translate(${pan.x + (CANVAS_W * (1 - zoom)) / 2}, ${
              pan.y + (CANVAS_H * (1 - zoom)) / 2
            }) scale(${zoom})`}
          >
            {/* Edges */}
            {filteredEdges.map((edge, idx) => {
              const from = positioned.get(edge.from);
              const to = positioned.get(edge.to);
              if (!from || !to) return null;

              const isHighlighted =
                selectedId && (edge.from === selectedId || edge.to === selectedId);
              const isDimmed = selectedId && !isHighlighted;
              const isInferred = edge.label === "inferred_signal";
              const mx = (from.x + to.x) / 2;
              const my = (from.y + to.y) / 2;

              return (
                <g
                  key={`${edge.from}-${edge.to}-${idx}`}
                  opacity={isDimmed ? 0.14 : 1}
                  className="transition-opacity duration-150"
                >
                  <line
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    stroke={isHighlighted ? "#0F766E" : isInferred ? "#6D28D9" : "#94A3B8"}
                    strokeWidth={isHighlighted ? 2.5 : 1.5}
                    strokeDasharray={isInferred ? "5 4" : undefined}
                  />
                  {showEdgeLabels && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x="-36"
                        y="-9"
                        width="72"
                        height="18"
                        rx="9"
                        fill="#FFFFFF"
                        stroke={isHighlighted ? "#99F6E4" : "#E2E6E4"}
                        strokeWidth="1"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isHighlighted ? "#134E4A" : "#64748B"}
                        fontSize="9"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {EDGE_LABELS[edge.label] || edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Nodes */}
            {[...positioned.values()].map((node) => {
              const style = KIND_STYLE[node.kind] || KIND_STYLE.entity;
              const isCenter = node.kind === "submission";
              const isSelected = selectedId === node.id;
              const isDimmed = connectedIds && !connectedIds.has(node.id);
              const boxW = isCenter ? 182 : 162;
              const boxH = isCenter ? 60 : 52;

              return (
                <g
                  key={node.id}
                  data-node={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  opacity={isDimmed ? 0.2 : 1}
                  className="cursor-pointer transition-opacity duration-150"
                  onClick={() => onSelectNode(node)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectNode(node);
                    }
                  }}
                >
                  {isSelected && (
                    <rect
                      x={-boxW / 2 - 4}
                      y={-boxH / 2 - 4}
                      width={boxW + 8}
                      height={boxH + 8}
                      rx="16"
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="2"
                      strokeDasharray="4 3"
                    />
                  )}
                  <rect
                    x={-boxW / 2}
                    y={-boxH / 2}
                    width={boxW}
                    height={boxH}
                    rx="12"
                    fill={style.fill}
                    stroke={style.stroke}
                    strokeWidth={isSelected || isCenter ? 2 : 1.3}
                    filter="url(#node-shadow)"
                  />
                  {/* Inline category icon */}
                  <g transform={`translate(${-boxW / 2 + 13}, ${-6})`}>
                    <NodeIcon kind={node.kind} color={style.sub} />
                  </g>
                  <text
                    x={-boxW / 2 + 31}
                    y={-8}
                    textAnchor="start"
                    fill={style.sub}
                    fontSize="8.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                    style={{ textTransform: "uppercase", letterSpacing: "0.08em" }}
                  >
                    {style.label}
                  </text>
                  <text
                    x={-boxW / 2 + 31}
                    y={10}
                    textAnchor="start"
                    fill={style.text}
                    fontSize="11.5"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {truncate(node.label, isCenter ? 19 : 17)}
                  </text>
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Bottom Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-subtle/60 px-4 py-2.5 text-[11px] text-ink-muted">
        <div className="flex flex-wrap items-center gap-3">
          {Object.entries(KIND_STYLE).map(([kind, st]) => (
            <span key={kind} className="inline-flex items-center gap-1.5">
              <span className={cn("h-2.5 w-2.5 rounded-full", st.dot)} />
              {st.label}
            </span>
          ))}
        </div>
        <span className="font-mono text-[10px] text-ink-subtle">
          Solid = observed · Dashed = AI inferred · Drag to pan
        </span>
      </div>
    </div>
  );
}
