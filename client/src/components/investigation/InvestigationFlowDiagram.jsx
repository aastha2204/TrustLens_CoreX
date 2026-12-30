import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  FileInput,
  FileSearch,
  ListChecks,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { cn } from "../../lib/cn.js";

const RISK_TONE = {
  critical: { box: "border-risk-critical-border bg-risk-critical-bg text-risk-critical", label: "Critical" },
  high: { box: "border-risk-high-border bg-risk-high-bg text-risk-high", label: "High Risk" },
  moderate: { box: "border-risk-moderate-border bg-risk-moderate-bg text-risk-moderate", label: "Caution" },
  low: { box: "border-risk-low-border bg-risk-low-bg text-risk-low", label: "Low Risk" },
  unknown: { box: "border-border bg-surface-subtle text-ink-secondary", label: "Unverified" },
};

/**
 * Connected visual pipeline populated strictly from real investigation counts:
 * Submitted Content -> Detected Signals -> Claims -> Evidence -> Assessment
 */
export function InvestigationFlowDiagram({ investigation, className }) {
  if (!investigation) return null;

  const sub = investigation.submission || {};
  const inputParts = [];
  if (sub.text) inputParts.push("Text");
  if (sub.url) inputParts.push("URL");
  if (sub.claim) inputParts.push("Claim");
  if (sub.file?.originalName) inputParts.push("File");
  const inputValue = inputParts.length > 0 ? inputParts.join(" + ") : investigation.type;

  const findings = investigation.findings || [];
  const signalCount = findings.filter((f) => f.severity !== "info").length;
  const claimCount = (investigation.claims || []).length;
  const evidenceCount =
    findings.filter((f) => f.origin === "observed" || f.origin === "external").length +
    (investigation.sources || []).length;

  const riskTone = RISK_TONE[investigation.riskLevel] || RISK_TONE.unknown;
  const AssessmentIcon =
    investigation.riskLevel === "high" || investigation.riskLevel === "critical"
      ? ShieldAlert
      : ShieldCheck;

  const steps = [
    {
      key: "input",
      label: "Submitted",
      value: inputValue,
      icon: FileInput,
      tone: "border-border-strong bg-surface text-ink",
      href: "#verdict",
    },
    {
      key: "signals",
      label: "Signals",
      value: `${signalCount} flagged`,
      icon: AlertTriangle,
      tone:
        signalCount > 0
          ? "border-risk-moderate-border bg-risk-moderate-bg/70 text-risk-moderate"
          : "border-border bg-surface-subtle text-ink-secondary",
      href: "#findings",
    },
    {
      key: "claims",
      label: "Claims",
      value: `${claimCount} found`,
      icon: ListChecks,
      tone:
        claimCount > 0
          ? "border-evidence-border bg-evidence-bg/70 text-evidence"
          : "border-border bg-surface-subtle text-ink-secondary",
      to: `/investigations/${investigation.id}/evidence`,
    },
    {
      key: "evidence",
      label: "Evidence",
      value: `${evidenceCount} items`,
      icon: FileSearch,
      tone:
        evidenceCount > 0
          ? "border-brand-border bg-brand-soft/80 text-brand-strong"
          : "border-border bg-surface-subtle text-ink-secondary",
      to: `/investigations/${investigation.id}/evidence`,
    },
    {
      key: "assessment",
      label: "Assessment",
      value: riskTone.label,
      icon: AssessmentIcon,
      tone: riskTone.box,
      href: "#verdict",
    },
  ];

  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface-subtle/50 p-3 sm:p-4",
        className
      )}
      aria-label="Investigation flow diagram"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          const nodeClass = cn(
            "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 flex-1 min-w-0 transition-transform duration-150 hover:-translate-y-0.5",
            step.tone
          );
          const inner = (
            <>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 leading-tight">
                <span className="block font-mono text-[9.5px] uppercase tracking-wider opacity-75">
                  {step.label}
                </span>
                <span className="block text-xs font-semibold truncate">
                  {step.value}
                </span>
              </span>
            </>
          );
          return (
            <div key={step.key} className="flex items-center gap-2 flex-1 min-w-0">
              {step.to ? (
                <Link to={step.to} className={nodeClass}>
                  {inner}
                </Link>
              ) : (
                <a href={step.href} className={nodeClass}>
                  {inner}
                </a>
              )}
              {idx < steps.length - 1 && (
                <ArrowRight
                  className="hidden sm:block h-3.5 w-3.5 text-ink-subtle shrink-0"
                  aria-hidden="true"
                />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
