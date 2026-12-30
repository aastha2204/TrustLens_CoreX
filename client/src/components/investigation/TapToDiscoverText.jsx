import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Clock,
  Eye,
  Info,
  KeyRound,
  Link2,
  MousePointerClick,
  UserX,
} from "lucide-react";
import { Badge } from "../ui/Badge.jsx";
import { getShortFindingLine } from "../../lib/plainFindingCopy.js";
import { cn } from "../../lib/cn.js";

const HIGHLIGHT_STYLE = {
  critical: "bg-risk-critical-bg text-risk-critical border-b-2 border-risk-critical",
  high: "bg-risk-high-bg text-risk-high border-b-2 border-risk-high",
  moderate: "bg-risk-moderate-bg text-risk-moderate border-b-2 border-risk-moderate",
  low: "bg-evidence-bg text-evidence border-b-2 border-evidence",
  info: "bg-surface-muted text-ink border-b-2 border-ink-subtle",
};

function iconForFinding(f) {
  const txt = `${f.title || ""} ${f.category || ""}`.toLowerCase();
  if (txt.includes("otp") || txt.includes("password") || txt.includes("credential")) return KeyRound;
  if (txt.includes("url") || txt.includes("link") || txt.includes("domain") || txt.includes("http")) return Link2;
  if (txt.includes("urgency") || txt.includes("deadline") || txt.includes("time")) return Clock;
  if (txt.includes("impersonat") || txt.includes("brand")) return UserX;
  if (f.severity === "high" || f.severity === "critical") return AlertTriangle;
  return Info;
}

function cleanSnippet(raw) {
  return String(raw || "")
    .replace(/^\.{2,3}\s*/, "")
    .replace(/\s*\.{2,3}$/, "")
    .trim();
}

function findRealRanges(text, findings, urls) {
  if (!text) return [];
  const lowerText = text.toLowerCase();
  const candidates = [];

  // 1. Match actual detected URLs embedded in submitted text
  (urls || []).forEach((u, idx) => {
    const str = String(u || "").trim();
    if (!str || str.length < 6) return;
    const pos = lowerText.indexOf(str.toLowerCase());
    if (pos !== -1) {
      candidates.push({
        id: `tap-url-${idx}`,
        start: pos,
        end: pos + str.length,
        title: "Embedded link",
        explanation: "Check the real domain before tapping this link.",
        severity: "moderate",
        category: "url",
      });
    }
  });

  // 2. Match actual evidence snippets from detected findings
  (findings || []).forEach((f, idx) => {
    if (!f?.evidence || f.severity === "info" || f.origin === "inference") return;
    const cleaned = cleanSnippet(f.evidence);
    if (cleaned.length < 6 || cleaned.length > 220) return;

    const pos = lowerText.indexOf(cleaned.toLowerCase());
    if (pos !== -1) {
      candidates.push({
        id: f.id || `tap-f-${idx}`,
        start: pos,
        end: pos + cleaned.length,
        title: f.title,
        explanation: getShortFindingLine(f),
        severity: f.severity || "moderate",
        category: f.category || "text",
      });
    }
  });

  // Sort by start, prefer higher severity & shorter crisp spans on overlap
  const sevRank = { critical: 4, high: 3, moderate: 2, low: 1, info: 0 };
  candidates.sort((a, b) => a.start - b.start || (sevRank[b.severity] || 0) - (sevRank[a.severity] || 0));

  const nonOverlapping = [];
  for (const c of candidates) {
    const overlaps = nonOverlapping.some((k) => !(c.end <= k.start || c.start >= k.end));
    if (!overlaps) nonOverlapping.push(c);
  }
  return nonOverlapping.sort((a, b) => a.start - b.start);
}

/**
 * Tap-to-Discover highlighter using ONLY real matched signals inside the user's submitted text.
 * Never fabricates highlights or hardcodes findings.
 */
export function TapToDiscoverText({ text = "", findings = [], urls = [], className }) {
  const ranges = useMemo(() => findRealRanges(text, findings, urls), [text, findings, urls]);
  const [activeId, setActiveId] = useState(null);

  if (!text || ranges.length === 0) return null;

  const active = ranges.find((r) => r.id === activeId) || ranges[0];
  const ActiveIcon = iconForFinding(active);

  const segments = [];
  let cursor = 0;
  for (const r of ranges) {
    if (r.start > cursor) {
      segments.push({ type: "plain", text: text.slice(cursor, r.start), key: `p-${cursor}` });
    }
    segments.push({ type: "hit", text: text.slice(r.start, r.end), hit: r, key: r.id });
    cursor = r.end;
  }
  if (cursor < text.length) {
    segments.push({ type: "plain", text: text.slice(cursor), key: `p-end` });
  }

  return (
    <div className={cn("rounded-xl border border-border bg-surface-subtle/50 p-4 space-y-3", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
          <MousePointerClick className="h-3.5 w-3.5 text-brand" />
          Tap highlighted parts
        </span>
        <Badge variant="observed" size="xs" icon={<Eye className="h-3 w-3" />}>
          {ranges.length} matched
        </Badge>
      </div>

      <p className="rounded-xl border border-border bg-surface p-3.5 text-sm leading-relaxed text-ink-secondary whitespace-pre-wrap break-words">
        {segments.map((seg) =>
          seg.type === "plain" ? (
            <span key={seg.key}>{seg.text}</span>
          ) : (
            <button
              key={seg.key}
              type="button"
              onClick={() => setActiveId(seg.hit.id)}
              className={cn(
                "inline text-left rounded px-1 py-0.5 font-medium transition-all cursor-pointer",
                HIGHLIGHT_STYLE[seg.hit.severity] || HIGHLIGHT_STYLE.moderate,
                active?.id === seg.hit.id && "ring-2 ring-ink/20"
              )}
            >
              {seg.text}
            </button>
          )
        )}
      </p>

      {active && (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface px-3.5 py-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-subtle border border-border text-ink-secondary mt-0.5">
            <ActiveIcon className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0 space-y-0.5">
            <p className="text-xs font-semibold text-ink">{active.title}</p>
            <p className="text-xs text-ink-secondary">{active.explanation}</p>
          </div>
        </div>
      )}
    </div>
  );
}
