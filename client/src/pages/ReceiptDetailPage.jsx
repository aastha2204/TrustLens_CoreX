import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  FileCheck2,
  Globe,
  Info,
  KeyRound,
  Link2,
  Loader2,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserX,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell, PublicNavbar } from "../components/layout/index.js";
import { getShortFindingLine } from "../lib/plainFindingCopy.js";
import {
  Badge,
  Button,
  Card,
  Gauge,
  RiskConfidenceBar,
} from "../components/ui/index.js";

const VerdictSeal3D = lazy(() => import("../components/three/VerdictSeal3D.jsx"));

const ORIGIN_META = {
  observed: { label: "Observed", variant: "observed", Icon: Eye },
  external: { label: "External", variant: "external", Icon: Link2 },
  inference: { label: "AI", variant: "inference", Icon: Sparkles },
};

const SEVERITY_VARIANT = {
  critical: "critical",
  high: "high",
  moderate: "moderate",
  low: "low",
  info: "neutral",
};

const SHORT_RISK_LINE = {
  critical: "Likely scam or phishing. Stop — don't share details or pay.",
  high: "Strong warning signs. Verify through an official channel first.",
  moderate: "Some caution signs. Double-check before acting.",
  low: "No obvious red flags found. External checks are limited.",
  unknown: "Not enough evidence to assess safely.",
};

function iconForWarning(f) {
  const txt = `${f.title || ""} ${f.category || ""}`.toLowerCase();
  if (txt.includes("otp") || txt.includes("password") || txt.includes("credential")) return KeyRound;
  if (txt.includes("url") || txt.includes("link") || txt.includes("domain") || txt.includes("http")) return Link2;
  if (txt.includes("urgency") || txt.includes("time")) return Clock;
  if (txt.includes("impersonat") || txt.includes("brand") || txt.includes("lookalike")) return UserX;
  if (f.severity === "high" || f.severity === "critical") return AlertTriangle;
  return Info;
}

function ReceiptDocument({ receipt, isPublicView }) {
  const snap = receipt.snapshot || {};
  const findings = snap.findings || [];
  const topWarnings = findings.filter((f) => f.severity !== "info").slice(0, 3);
  const sources = snap.sources || [];
  const unknowns = snap.unknowns || [];
  const claims = snap.claims || [];
  const topAction = (snap.nextActions || [])[0] || null;

  const evidenceCounts = {
    observed: findings.filter((f) => f.origin === "observed").length,
    external: findings.filter((f) => f.origin === "external").length,
    inference: findings.filter((f) => f.origin === "inference").length,
  };

  const oneLineVerdict =
    SHORT_RISK_LINE[receipt.riskLevel] || SHORT_RISK_LINE.unknown;

  return (
    <article className="rounded-2xl border border-border bg-surface shadow-[var(--shadow-panel)] overflow-hidden print:shadow-none print:border-border-strong animate-tl-reveal">
      {/* Dimensional Spatial Receipt Header */}
      <div className="tl-spatial-void text-white px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-teal-500/30">
        <div className="flex items-center gap-2">
          <FileCheck2 className="h-4 w-4 text-cyan-300" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-cyan-200 font-semibold">
            Trust Receipt
          </span>
          {isPublicView && (
            <span className="font-mono text-[10px] rounded-full border border-teal-400/35 bg-teal-500/15 px-2 py-0.5 text-teal-100">
              Public snapshot
            </span>
          )}
          {(receipt.analysisMode === "demo_sample" || receipt.isSampleData) && (
            <span className="font-mono text-[10px] rounded-full border border-amber-300/50 bg-amber-400/15 px-2 py-0.5 text-amber-200">
              Sample data
            </span>
          )}
        </div>

        <div className="font-mono text-[11px] text-slate-300 flex items-center gap-3">
          <span>ID: {receipt.receiptRef || (receipt.shareToken || "").slice(0, 10)}</span>
          <span>·</span>
          <span>{new Date(receipt.createdAt || receipt.savedAt).toLocaleDateString()}</span>
        </div>
      </div>

      {/* Visual 5-second summary with dimensional 3D verdict seal */}
      <div className="p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative flex items-center justify-center shrink-0">
            <Gauge
              score={receipt.riskScore}
              level={receipt.riskLevel === "unknown" ? "insufficient" : receipt.riskLevel}
              caption="Risk"
              size={132}
              showScaleHint
            />
          </div>

          <div className="flex-1 space-y-2.5 text-center sm:text-left min-w-0">
            <Badge variant={SEVERITY_VARIANT[receipt.riskLevel] || "neutral"} dot>
              {String(receipt.riskLevel || "unknown").toUpperCase()} RISK
            </Badge>
            <h2 className="font-display text-3xl tracking-tight text-ink leading-tight">
              {snap.verdictLabel || receipt.title}
            </h2>
            <p className="text-sm font-medium text-ink-secondary">
              {oneLineVerdict}
            </p>
          </div>

          <div className="hidden md:block h-24 w-24 shrink-0 print:hidden">
            <Suspense fallback={null}>
              <VerdictSeal3D riskLevel={receipt.riskLevel || "unknown"} className="h-24 w-24" />
            </Suspense>
          </div>
        </div>

        {/* Top 3 Warning Signs */}
        {topWarnings.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {topWarnings.map((w, idx) => {
              const Icon = iconForWarning(w);
              return (
                <div
                  key={w.id || idx}
                  className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle/60 p-3"
                >
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface border border-border text-risk-high">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-ink leading-snug line-clamp-2">
                      {getShortFindingLine(w)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Visual Evidence Summary */}
        <RiskConfidenceBar
          riskLevel={receipt.riskLevel}
          riskScore={receipt.riskScore}
          confidenceLevel={receipt.confidenceLevel}
          evidenceCounts={evidenceCounts}
        />

        {/* One Clear Recommended Action */}
        {topAction && (
          <div className="flex items-start gap-3 rounded-xl border border-brand-border bg-brand-soft/50 px-4 py-3">
            <ShieldCheck className="h-4 w-4 text-brand-strong shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-wider text-brand-strong">
                Recommended action
              </p>
              <p className="text-sm font-semibold text-ink">{topAction.title}</p>
            </div>
          </div>
        )}

        {/* Expandable Technical Details */}
        <details className="group border-t border-border pt-4 text-xs">
          <summary className="inline-flex items-center gap-1.5 cursor-pointer font-medium text-ink-muted hover:text-ink list-none">
            <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
            View technical snapshot details ({findings.length} findings · {claims.length} claims)
          </summary>

          <div className="mt-4 space-y-4">
            {snap.explanation && (
              <p className="text-ink-secondary leading-relaxed">{snap.explanation}</p>
            )}

            {(snap.submissionPreview?.url || snap.submissionPreview?.file?.sha256) && (
              <div className="rounded-xl border border-border bg-surface-subtle/50 p-3 font-mono text-[11px] text-ink-muted space-y-1 break-all">
                {snap.submissionPreview.url && <p>URL: {snap.submissionPreview.url}</p>}
                {snap.submissionPreview.file?.sha256 && (
                  <p>
                    {snap.submissionPreview.file.originalName
                      ? `${snap.submissionPreview.file.originalName} · `
                      : `${snap.submissionPreview.file.mimeType} · `}
                    SHA-256: {snap.submissionPreview.file.sha256}
                  </p>
                )}
              </div>
            )}

            {findings.length > 0 && (
              <ul className="space-y-1.5">
                {findings.map((f, idx) => {
                  const origin = ORIGIN_META[f.origin] || ORIGIN_META.observed;
                  return (
                    <li
                      key={f.id || idx}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle/30 px-3 py-2"
                    >
                      <span className="font-medium text-ink truncate">{f.title}</span>
                      <Badge variant={origin.variant} size="xs">
                        {origin.label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}

            {sources.length > 0 && (
              <div className="space-y-1">
                <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  Sources
                </p>
                {sources.map((s, i) => (
                  <a
                    key={i}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 font-mono text-[11px] text-evidence hover:underline break-all"
                  >
                    {s.url || s.label}
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}

            {unknowns.length > 0 && (
              <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                {unknowns.map((u, i) => (
                  <li key={i}>{u}</li>
                ))}
              </ul>
            )}
          </div>
        </details>
      </div>
    </article>
  );
}

export function ReceiptDetailPage({ isPublic = false }) {
  const { id, token } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [receipt, setReceipt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const endpoint = isPublic
      ? `/api/receipts/public/${token}`
      : `/api/receipts/${id}`;

    apiRequest(endpoint)
      .then((data) => {
        if (active) setReceipt(data.receipt);
      })
      .catch((err) => {
        if (active) setError(err.message || "Trust Receipt unavailable.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, token, isPublic]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleCopyLink = async () => {
    const shareUrl = `${window.location.origin}/shared/${receipt.shareToken}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy share link:", shareUrl);
    }
  };

  const handleTogglePublic = async () => {
    try {
      const data = await apiRequest(`/api/receipts/${receipt.id}/share`, {
        method: "PATCH",
        body: { isPublic: !receipt.isPublic },
      });
      setReceipt(data.receipt);
    } catch (err) {
      setError(err.message || "Could not update sharing setting.");
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this saved Trust Receipt?")) return;
    try {
      await apiRequest(`/api/receipts/${receipt.id}`, { method: "DELETE" });
      navigate("/receipts", { replace: true });
    } catch (err) {
      setError(err.message || "Could not delete receipt.");
    }
  };

  const body = loading ? (
    <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
      <Loader2 className="h-4 w-4 animate-spin text-brand" />
      Loading receipt...
    </div>
  ) : error || !receipt ? (
    <Card padding="lg" className="max-w-xl mx-auto space-y-4">
      <div className="flex items-center gap-2 text-risk-high">
        <AlertCircle className="h-5 w-5" />
        <h2 className="text-base font-semibold">Receipt unavailable</h2>
      </div>
      <p className="text-sm text-ink-muted">{error || "Not found."}</p>
      <Link to={isPublic ? "/" : "/receipts"}>
        <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
          {isPublic ? "Home" : "Saved Receipts"}
        </Button>
      </Link>
    </Card>
  ) : (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Link
          to={isPublic ? "/" : "/receipts"}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {isPublic ? "TrustLens" : "Saved Receipts"}
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="h-3.5 w-3.5" />}
            onClick={() => window.print()}
          >
            Print
          </Button>

          {!isPublic && (
            <>
              <Button
                variant="secondary"
                size="sm"
                leftIcon={
                  receipt.isPublic ? (
                    <Globe className="h-3.5 w-3.5 text-brand" />
                  ) : (
                    <Lock className="h-3.5 w-3.5" />
                  )
                }
                onClick={handleTogglePublic}
                title={
                  receipt.isPublic
                    ? "Public link active — click to make private"
                    : "Private — click to enable sanitized share link"
                }
              >
                {receipt.isPublic ? "Public" : "Private"}
              </Button>

              <Button
                variant="ink"
                size="sm"
                disabled={!receipt.isPublic}
                leftIcon={
                  copied ? (
                    <Check className="h-3.5 w-3.5 text-brand-border" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )
                }
                onClick={handleCopyLink}
              >
                {copied ? "Copied" : "Share Link"}
              </Button>

              <Button
                variant="danger-soft"
                size="sm"
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                onClick={handleDelete}
                aria-label="Delete receipt"
              >
                Delete
              </Button>
            </>
          )}
        </div>
      </div>

      <ReceiptDocument receipt={receipt} isPublicView={isPublic} />

      {!isPublic && receipt.investigationId && (
        <div className="flex justify-end print:hidden">
          <Link to={`/investigations/${receipt.investigationId}`}>
            <Button variant="ghost" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
              Full report
            </Button>
          </Link>
        </div>
      )}
    </div>
  );

  if (isPublic) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <div className="print:hidden">
          <PublicNavbar user={user} />
        </div>
        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {body}
        </main>
      </div>
    );
  }

  return (
    <AppShell
      title="Trust Receipt"
      subtitle="Compact snapshot"
      user={user}
      onLogout={handleLogout}
    >
      {body}
    </AppShell>
  );
}
