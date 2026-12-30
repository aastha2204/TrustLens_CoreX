import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileInput,
  HelpCircle,
  Link2,
  Quote,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { Badge } from "../ui/Badge.jsx";
import { cn } from "../../lib/cn.js";

const STAGE_HEADERS = [
  "Submitted",
  "Claims",
  "Evidence",
  "Verification",
  "Conclusion",
];

const COL_X = [90, 290, 510, 730, 930];
const MAP_W = 1020;

const NODE_TONE = {
  submission: {
    pill: "bg-ink text-white border-ink shadow-[var(--shadow-panel)]",
    iconBg: "bg-white/15 text-brand-border",
    stroke: "#0F172A",
    Icon: FileInput,
  },
  claim: {
    pill: "bg-surface text-ink border-risk-moderate-border shadow-[var(--shadow-card)] hover:border-risk-moderate",
    iconBg: "bg-risk-moderate-bg text-risk-moderate",
    stroke: "#B45309",
    Icon: Quote,
  },
  supporting: {
    pill: "bg-risk-low-bg/90 text-ink border-risk-low-border shadow-[var(--shadow-card)] hover:border-risk-low",
    iconBg: "bg-surface text-risk-low",
    stroke: "#15803D",
    Icon: CheckCircle2,
  },
  contradicting: {
    pill: "bg-risk-high-bg/90 text-ink border-risk-high-border shadow-[var(--shadow-card)] hover:border-risk-high",
    iconBg: "bg-surface text-risk-high",
    stroke: "#B91C1C",
    Icon: XCircle,
  },
  observed: {
    pill: "bg-surface text-ink border-border-strong shadow-[var(--shadow-card)] hover:border-ink-subtle",
    iconBg: "bg-surface-subtle text-ink",
    stroke: "#475569",
    Icon: Eye,
  },
  inference: {
    pill: "bg-inference-bg/85 text-ink border-inference-border shadow-[var(--shadow-card)] hover:border-inference",
    iconBg: "bg-surface text-inference",
    stroke: "#6D28D9",
    Icon: Sparkles,
  },
  external: {
    pill: "bg-evidence-bg/85 text-ink border-evidence-border shadow-[var(--shadow-card)] hover:border-evidence",
    iconBg: "bg-surface text-evidence",
    stroke: "#1D4ED8",
    Icon: Link2,
  },
  unverified: {
    pill: "bg-surface-subtle text-ink-secondary border-dashed border-border-strong",
    iconBg: "bg-surface text-ink-subtle",
    stroke: "#94A3B8",
    Icon: HelpCircle,
  },
  conclusion_high: {
    pill: "bg-risk-high-bg text-risk-high border-risk-high-border shadow-[var(--shadow-panel)]",
    iconBg: "bg-surface text-risk-high",
    stroke: "#B91C1C",
    Icon: ShieldAlert,
  },
  conclusion_mid: {
    pill: "bg-risk-moderate-bg text-risk-moderate border-risk-moderate-border shadow-[var(--shadow-panel)]",
    iconBg: "bg-surface text-risk-moderate",
    stroke: "#B45309",
    Icon: AlertTriangle,
  },
  conclusion_low: {
    pill: "bg-risk-low-bg text-risk-low border-risk-low-border shadow-[var(--shadow-panel)]",
    iconBg: "bg-surface text-risk-low",
    stroke: "#15803D",
    Icon: ShieldCheck,
  },
  conclusion_unknown: {
    pill: "bg-surface-subtle text-ink-secondary border-border-strong shadow-[var(--shadow-panel)]",
    iconBg: "bg-surface text-ink-muted",
    stroke: "#64748B",
    Icon: HelpCircle,
  },
};

function distributeY(count, mapH) {
  if (count <= 0) return [];
  if (count === 1) return [mapH / 2];
  const top = 88;
  const bottom = mapH - 52;
  const step = (bottom - top) / (count - 1);
  return Array.from({ length: count }, (_, i) => top + i * step);
}

function buildRealMap(investigation) {
  const nodes = [];
  const edges = [];

  const claimsRaw = (investigation.claims || []).slice(0, 5);
  const findingsRaw = (investigation.findings || []).filter((f) => f.severity !== "info").slice(0, 4);
  const sourcesRaw = (investigation.sources || []).slice(0, 3);

  // Build real Evidence nodes (supporting, contradicting, observed, external, AI, unverified)
  const evItems = [];
  claimsRaw.forEach((c, ci) => {
    const cid = c.id || `claim-${ci}`;
    (c.supportingEvidence || []).slice(0, 2).forEach((text, ei) => {
      evItems.push({
        id: `ev-sup-${ci}-${ei}`,
        label: text,
        kind: "supporting",
        relation: "Supports claim",
        status: c.origin === "inference" ? "AI inference" : "Observed in submission",
        source: c.origin === "external" ? "External source" : c.origin === "inference" ? "Gemini AI analysis" : "Submitted text",
        explanation: text,
        linkedClaimId: cid,
        verificationKey: c.origin === "external" ? "ver-external" : c.origin === "inference" ? "ver-ai" : "ver-observed",
      });
    });
    (c.contradictingEvidence || []).slice(0, 2).forEach((text, ei) => {
      evItems.push({
        id: `ev-con-${ci}-${ei}`,
        label: text,
        kind: "contradicting",
        relation: "Contradicts claim",
        status: c.origin === "inference" ? "AI inference" : "Observed in submission",
        source: c.origin === "external" ? "External source" : c.origin === "inference" ? "Gemini AI analysis" : "Submitted text",
        explanation: text,
        linkedClaimId: cid,
        verificationKey: c.origin === "external" ? "ver-external" : c.origin === "inference" ? "ver-ai" : "ver-observed",
      });
    });
  });

  // Add real external sources & top observed/AI findings when sparse
  sourcesRaw.forEach((src, i) => {
    evItems.push({
      id: `ev-src-${i}`,
      label: src.label || src.url || "External probe",
      kind: "external",
      relation: "External metadata",
      status: "Externally probed",
      source: src.url || "SSRF-safe HTTP probe",
      sourceUrl: src.url || null,
      explanation: src.note || "Metadata retrieved during live check.",
      retrievedAt: src.retrievedAt || null,
      linkedClaimId: null,
      verificationKey: "ver-external",
    });
  });

  if (evItems.length < 4) {
    findingsRaw.slice(0, 4 - evItems.length).forEach((f, i) => {
      const k = f.origin === "external" ? "external" : f.origin === "inference" ? "inference" : "observed";
      evItems.push({
        id: `ev-find-${i}`,
        label: f.title,
        kind: k,
        relation: f.severity === "high" || f.severity === "critical" ? "Warning signal" : "Detected clue",
        status: f.origin === "external" ? "Externally probed" : f.origin === "inference" ? "AI inference" : "Observed locally",
        source: f.origin === "external" ? "Live URL check" : f.origin === "inference" ? "Gemini AI analysis" : "Submitted content",
        explanation: f.summary || f.evidence || "",
        linkedClaimId: null,
        verificationKey: k === "external" ? "ver-external" : k === "inference" ? "ver-ai" : "ver-observed",
      });
    });
  }

  // Honest unverified node if no external sources succeeded
  if (sourcesRaw.length === 0) {
    evItems.push({
      id: "ev-unverified",
      label: "No external verification",
      kind: "unverified",
      relation: "Missing evidence",
      status: "Not verified",
      source: "External sources",
      explanation: "No live external fact-check or URL probe returned data for this investigation.",
      linkedClaimId: null,
      verificationKey: "ver-unverified",
    });
  }

  const finalEv = evItems.slice(0, 7);

  // Real Verification bucket nodes
  const verKeys = [...new Set(finalEv.map((e) => e.verificationKey))];
  const verMeta = {
    "ver-external": { label: "External Probe", kind: "external", explanation: "Metadata fetched directly via SSRF-safe probe." },
    "ver-observed": { label: "Local Checks", kind: "observed", explanation: "Pattern & signature checks run on the submitted content." },
    "ver-ai": { label: "AI Inference", kind: "inference", explanation: "Interpretation produced by Gemini (not an external fact-check)." },
    "ver-unverified": { label: "Not Verified", kind: "unverified", explanation: "External verification was unavailable or blocked." },
  };

  // Compute dynamic map height so curves breathe generously
  const maxRows = Math.max(2, claimsRaw.length, finalEv.length, verKeys.length);
  const mapH = Math.max(360, maxRows * 76 + 96);

  // Column 0: Submission
  nodes.push({
    id: "root",
    col: 0,
    x: COL_X[0],
    y: mapH / 2,
    kind: "submission",
    label: investigation.title.slice(0, 26),
    relation: "Original input",
    status: String(investigation.type || "input").toUpperCase(),
    source: "Submitted by user",
    explanation: `Investigation started ${new Date(investigation.createdAt).toLocaleString()}.`,
  });

  // Column 1: Claims
  const claimYs = distributeY(claimsRaw.length || 1, mapH);
  const claimIds = [];
  if (claimsRaw.length === 0) {
    nodes.push({
      id: "no-claim",
      col: 1,
      x: COL_X[1],
      y: claimYs[0],
      kind: "unverified",
      label: "No claims extracted",
      relation: "Input type",
      status: "None found",
      source: "Text extractor",
      explanation: "No separate factual statements were extracted from this submission.",
    });
    edges.push({ from: "root", to: "no-claim", kind: "unverified" });
    claimIds.push("no-claim");
  } else {
    claimsRaw.forEach((c, i) => {
      const id = c.id || `claim-${i}`;
      claimIds.push(id);
      nodes.push({
        id,
        col: 1,
        x: COL_X[1],
        y: claimYs[i],
        kind: "claim",
        label: c.statement,
        relation: `Claim ${i + 1}`,
        status: c.status || "unverified",
        source: c.origin === "inference" ? "AI extraction" : "Observed in text",
        explanation: c.reasoning || "Click linked evidence nodes to inspect details.",
      });
      edges.push({ from: "root", to: id, kind: "claim" });
    });
  }

  // Column 2: Evidence
  const evYs = distributeY(finalEv.length, mapH);
  finalEv.forEach((ev, i) => {
    nodes.push({
      id: ev.id,
      col: 2,
      x: COL_X[2],
      y: evYs[i],
      ...ev,
    });
    if (ev.linkedClaimId && claimIds.includes(ev.linkedClaimId)) {
      edges.push({ from: ev.linkedClaimId, to: ev.id, kind: ev.kind });
    } else {
      // Connect general evidence cleanly to the first claim or root placeholder
      edges.push({ from: claimIds[0], to: ev.id, kind: ev.kind });
    }
    edges.push({ from: ev.id, to: ev.verificationKey, kind: ev.kind });
  });

  // Column 3: Verification
  const verYs = distributeY(verKeys.length, mapH);
  verKeys.forEach((vk, i) => {
    const meta = verMeta[vk];
    nodes.push({
      id: vk,
      col: 3,
      x: COL_X[3],
      y: verYs[i],
      kind: meta.kind,
      label: meta.label,
      relation: "Verification method",
      status: meta.label,
      source: "TrustLens pipeline",
      explanation: meta.explanation,
    });
    edges.push({ from: vk, to: "conclusion", kind: meta.kind });
  });

  // Column 4: Conclusion
  const risk = investigation.riskLevel || "unknown";
  const conclusionKind =
    risk === "high" || risk === "critical"
      ? "conclusion_high"
      : risk === "moderate"
      ? "conclusion_mid"
      : risk === "low"
      ? "conclusion_low"
      : "conclusion_unknown";
  const conclusionLabel =
    risk === "high" || risk === "critical"
      ? "Dangerous"
      : risk === "moderate"
      ? "Suspicious"
      : risk === "low"
      ? "Safe"
      : "Unable to Verify";

  nodes.push({
    id: "conclusion",
    col: 4,
    x: COL_X[4],
    y: mapH / 2,
    kind: conclusionKind,
    label: conclusionLabel,
    relation: "Final assessment",
    status: `${investigation.confidenceLevel || "insufficient"} confidence`,
    source: investigation.analysisMode === "live" ? "AI + Checks" : "Checks Only",
    explanation: investigation.summary?.explanation || "Overall result based strictly on collected items.",
  });

  return { nodes, edges, mapH };
}

function getConnectedSubgraph(startId, edges) {
  if (!startId) return null;
  const nodeSet = new Set([startId]);
  const edgeSet = new Set();

  // Traverse forward and backward so clicking a claim lights up its full pathway!
  const walk = (id, dir) => {
    edges.forEach((e, idx) => {
      if (dir === "fwd" && e.from === id && !nodeSet.has(e.to)) {
        nodeSet.add(e.to);
        edgeSet.add(idx);
        walk(e.to, "fwd");
      } else if (dir === "fwd" && e.from === id) {
        edgeSet.add(idx);
      }
      if (dir === "bwd" && e.to === id && !nodeSet.has(e.from)) {
        nodeSet.add(e.from);
        edgeSet.add(idx);
        walk(e.from, "bwd");
      } else if (dir === "bwd" && e.to === id) {
        edgeSet.add(idx);
      }
    });
  };

  walk(startId, "fwd");
  walk(startId, "bwd");
  return { nodeSet, edgeSet };
}

function shortLabel(str, max = 26) {
  const s = String(str || "");
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

export function EvidenceMap({ investigation, selectedNode, onSelectNode }) {
  const { nodes, edges, mapH } = useMemo(
    () => buildRealMap(investigation),
    [investigation]
  );

  const byId = useMemo(() => {
    const m = new Map();
    nodes.forEach((n) => m.set(n.id, n));
    return m;
  }, [nodes]);

  const activeGraph = useMemo(
    () => getConnectedSubgraph(selectedNode?.id || null, edges),
    [selectedNode, edges]
  );

  return (
    <div className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-card)] overflow-hidden">
      {/* Top Legend & Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-subtle/60 px-4 py-2.5 text-[11px] text-ink-muted">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-risk-low" />
            Supporting
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-risk-high" />
            Contradicting
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-risk-moderate" />
            Claim
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-evidence" />
            External
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-inference" />
            AI inference
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border border-dashed border-ink-subtle" />
            Unverified
          </span>
        </div>

        {selectedNode && (
          <button
            type="button"
            onClick={() => onSelectNode(null)}
            className="inline-flex items-center gap-1 font-medium text-brand-strong hover:text-brand"
          >
            <RotateCcw className="h-3 w-3" />
            Reset highlight
          </button>
        )}
      </div>

      {/* Deep spatial obsidian-emerald stage with glowing curved data beams */}
      <div className="overflow-x-auto tl-spatial-void relative">
        <div className="pointer-events-none absolute inset-0 tl-spatial-grid opacity-30" />
        <div className="relative mx-auto" style={{ width: MAP_W, height: mapH }}>
          {/* Column headers */}
          {STAGE_HEADERS.map((label, i) => (
            <div
              key={label}
              className="absolute top-3 -translate-x-1/2 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-teal-200/75"
              style={{ left: COL_X[i] }}
            >
              {label}
            </div>
          ))}

          {/* Smooth curved cubic Bézier edges with animated data flow */}
          <svg
            width={MAP_W}
            height={mapH}
            className="absolute inset-0 pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <pattern id="em-dots" width="28" height="28" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="1" fill="#5EEAD4" opacity="0.22" />
              </pattern>
              <filter id="em-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <rect width={MAP_W} height={mapH} fill="url(#em-dots)" />

            {edges.map((e, idx) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;

              const isLit = !activeGraph || activeGraph.edgeSet.has(idx);
              const tone = NODE_TONE[e.kind] || NODE_TONE.observed;
              const startX = a.x + 74;
              const endX = b.x - 74;
              const cx = (startX + endX) / 2;
              const d = `M ${startX} ${a.y} C ${cx} ${a.y}, ${cx} ${b.y}, ${endX} ${b.y}`;
              const isDashed = e.kind === "unverified" || e.kind === "inference";
              const glowStroke = tone.stroke === "#0F172A" ? "#22D3EE" : tone.stroke;

              return (
                <g key={`${e.from}-${e.to}-${idx}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke={isLit ? glowStroke : "#334155"}
                    strokeWidth={activeGraph && isLit ? 2.6 : 1.7}
                    strokeDasharray={isDashed ? "5 4" : undefined}
                    opacity={isLit ? (activeGraph ? 0.95 : 0.65) : 0.14}
                    filter={isLit ? "url(#em-glow)" : undefined}
                    className="transition-all duration-200"
                  />
                  {isLit && (
                    <path
                      d={d}
                      fill="none"
                      stroke="#E0F2FE"
                      strokeWidth="1.3"
                      strokeDasharray="6 22"
                      opacity={activeGraph ? 0.9 : 0.45}
                      className="animate-tl-dash-flow"
                    />
                  )}
                </g>
              );
            })}
          </svg>

          {/* Designed translucent 3D capsule nodes positioned over the curved SVG */}
          {nodes.map((node) => {
            const tone = NODE_TONE[node.kind] || NODE_TONE.observed;
            const Icon = tone.Icon;
            const isSelected = selectedNode?.id === node.id;
            const isDimmed = activeGraph && !activeGraph.nodeSet.has(node.id);

            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onSelectNode(isSelected ? null : node)}
                style={{ left: node.x, top: node.y, width: 148 }}
                className={cn(
                  "absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl border px-2.5 py-2 flex items-center gap-2 text-left transition-all duration-200 cursor-pointer shadow-[0_12px_28px_-10px_rgba(2,6,23,0.75)]",
                  tone.pill,
                  isSelected && "ring-2 ring-cyan-300 ring-offset-2 ring-offset-[#06121A] scale-[1.06] z-10",
                  isDimmed ? "opacity-20 scale-[0.96]" : "hover:-translate-y-[calc(50%+3px)] hover:scale-[1.03]"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl",
                    tone.iconBg
                  )}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1 text-[11px] font-semibold leading-tight line-clamp-2">
                  {shortLabel(node.label, 34)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Node Inspector Strip */}
      <div className="border-t border-border bg-surface px-5 py-4">
        {!selectedNode ? (
          <p className="text-xs text-ink-muted text-center">
            Click any claim, evidence, or verification node above to highlight its full path and inspect details.
          </p>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="outline" size="xs" mono>
                  {selectedNode.relation}
                </Badge>
                <Badge
                  variant={
                    selectedNode.kind === "supporting"
                      ? "low"
                      : selectedNode.kind === "contradicting" || selectedNode.kind === "conclusion_high"
                      ? "high"
                      : selectedNode.kind === "inference"
                      ? "inference"
                      : selectedNode.kind === "external"
                      ? "external"
                      : "neutral"
                  }
                  size="xs"
                >
                  {selectedNode.status}
                </Badge>
              </div>
              <p className="text-sm font-semibold text-ink break-words">
                {selectedNode.label}
              </p>
              <p className="text-xs text-ink-secondary leading-relaxed">
                {selectedNode.explanation}
              </p>
            </div>

            <div className="text-[11px] font-mono text-ink-muted sm:text-right shrink-0 space-y-1">
              <p>Source: {selectedNode.source}</p>
              {selectedNode.retrievedAt && (
                <p>{new Date(selectedNode.retrievedAt).toLocaleString()}</p>
              )}
              {selectedNode.sourceUrl && (
                <a
                  href={selectedNode.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-evidence hover:underline block"
                >
                  Open source ↗
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
