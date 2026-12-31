import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Clock,
  ExternalLink,
  Eye,
  FileCheck2,
  FileSearch,
  FileText,
  HelpCircle,
  Info,
  KeyRound,
  Link2,
  Loader2,
  Network,
  PhoneCall,
  Plus,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserX,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { InvestigationTabs } from "../components/investigation/InvestigationTabs.jsx";
import { TapToDiscoverText } from "../components/investigation/TapToDiscoverText.jsx";
import { VoiceTranscriptCard } from "../components/voice/VoiceTranscriptCard.jsx";
import { getShortFindingLine } from "../lib/plainFindingCopy.js";
import { Badge, Button, Card, CardContent } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const VerdictSeal3D = lazy(() => import("../components/three/VerdictSeal3D.jsx"));

function deriveVerdict(riskLevel, confidenceLevel, warningCount) {
  if (riskLevel === "critical" || riskLevel === "high") {
    return {
      label: "Dangerous",
      tone: "bg-risk-high-bg border-risk-high-border text-risk-high",
      badge: "high",
      Icon: ShieldAlert,
      summary:
        riskLevel === "critical"
          ? "Strong scam signs found. Do not reply, click links, or share details."
          : "Serious warning signs found. Verify independently before doing anything.",
    };
  }
  if (riskLevel === "moderate") {
    return {
      label: "Suspicious",
      tone: "bg-risk-moderate-bg border-risk-moderate-border text-risk-moderate",
      badge: "moderate",
      Icon: AlertTriangle,
      summary: "Some caution signs appeared. Double-check through an official source.",
    };
  }
  if (riskLevel === "low" && confidenceLevel !== "insufficient") {
    return {
      label: "Safe",
      tone: "bg-risk-low-bg border-risk-low-border text-risk-low",
      badge: "low",
      Icon: ShieldCheck,
      summary:
        warningCount === 0
          ? "No obvious warning signs found. Still confirm high-stakes requests."
          : "Low risk signals overall. Stay cautious with unexpected requests.",
    };
  }
  return {
    label: "Unable to Verify",
    tone: "bg-surface-subtle border-border-strong text-ink-secondary",
    badge: "neutral",
    Icon: HelpCircle,
    summary: "There isn't enough evidence here to safely mark this safe or dangerous.",
  };
}

const CONFIDENCE_LABEL = {
  high: "High confidence",
  medium: "Medium confidence",
  low: "Low confidence",
  insufficient: "Limited evidence",
};

const ORIGIN_META = {
  observed: { label: "Observed", variant: "observed", Icon: Eye },
  external: { label: "External", variant: "external", Icon: Link2 },
  inference: { label: "AI", variant: "inference", Icon: Sparkles },
};

function iconForWarning(f) {
  const txt = `${f.title || ""} ${f.category || ""}`.toLowerCase();
  if (txt.includes("otp") || txt.includes("password") || txt.includes("credential")) return KeyRound;
  if (txt.includes("url") || txt.includes("link") || txt.includes("domain") || txt.includes("http")) return Link2;
  if (txt.includes("urgency") || txt.includes("time") || txt.includes("deadline")) return Clock;
  if (txt.includes("impersonat") || txt.includes("brand") || txt.includes("lookalike")) return UserX;
  if (txt.includes("file") || txt.includes("pdf")) return FileText;
  if (f.severity === "high" || f.severity === "critical") return AlertTriangle;
  return Info;
}

export function InvestigationReportPage() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [doneActions, setDoneActions] = useState({});
  const [deleting, setDeleting] = useState(false);
  const [savingReceipt, setSavingReceipt] = useState(false);
  const [receiptSaved, setReceiptSaved] = useState(null);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    apiRequest(`/api/investigations/${id}`)
      .then((data) => {
        if (!active) return;
        if (data.investigation.status === "analyzing") {
          navigate(`/investigations/${id}/analyzing`, { replace: true });
          return;
        }
        setInvestigation(data.investigation);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load report.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, navigate]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this investigation report?")) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/investigations/${id}`, { method: "DELETE" });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.message || "Could not delete.");
      setDeleting(false);
    }
  };

  const handleSaveReceipt = async () => {
    setSavingReceipt(true);
    setError("");
    try {
      const data = await apiRequest("/api/receipts", {
        method: "POST",
        body: { investigationId: id },
      });
      setReceiptSaved(data.receipt);
    } catch (err) {
      setError(err.message || "Could not save receipt.");
    } finally {
      setSavingReceipt(false);
    }
  };

  if (loading) {
    return (
      <AppShell title="Investigation Report" user={user} onLogout={handleLogout}>
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Loading report...
        </div>
      </AppShell>
    );
  }

  if (error || !investigation) {
    return (
      <AppShell title="Investigation Report" user={user} onLogout={handleLogout}>
        <Card padding="lg" className="max-w-xl space-y-4">
          <div className="flex items-center gap-2 text-risk-high">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-base font-semibold">Report unavailable</h2>
          </div>
          <p className="text-sm text-ink-muted">{error || "Not found or no access."}</p>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Dashboard
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const findings = investigation.findings || [];
  const warningFindings = findings.filter((f) => f.severity !== "info").slice(0, 3);
  const actions = investigation.nextActions || [];
  const claims = investigation.claims || [];
  const sources = investigation.sources || [];
  const unknowns = investigation.unknowns || [];
  const isLiveAi = investigation.analysisMode === "live";
  const isSample = investigation.analysisMode === "demo_sample" || Boolean(investigation.isSampleData);

  const verdict = deriveVerdict(
    investigation.riskLevel,
    investigation.confidenceLevel,
    warningFindings.length
  );
  const VerdictIcon = verdict.Icon;

  const isIndiaFraudRelevant =
    (investigation.riskLevel === "high" || investigation.riskLevel === "critical") &&
    /(otp|password|credential|bank|upi|payment|kyc|fee|refund|card|crypto|wallet|sbi|hdfc|icici|axis|paytm|phonepe)/i.test(
      `${investigation.title} ${investigation.submission?.text || ""} ${findings.map((f) => f.title).join(" ")}`
    );

  return (
    <AppShell
      title="Investigation Report"
      subtitle={investigation.title}
      user={user}
      onLogout={handleLogout}
      headerActions={
        <div className="flex items-center gap-2">
          {receiptSaved ? (
            <Link to={`/receipts/${receiptSaved.id}`}>
              <Button variant="primary" size="sm" leftIcon={<FileCheck2 className="h-3.5 w-3.5" />}>
                View Receipt
              </Button>
            </Link>
          ) : (
            <Button
              variant="primary"
              size="sm"
              loading={savingReceipt}
              leftIcon={<FileCheck2 className="h-3.5 w-3.5" />}
              onClick={handleSaveReceipt}
            >
              Save Receipt
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Printer className="h-3.5 w-3.5" />}
            onClick={() => window.print()}
            className="hidden sm:inline-flex"
          >
            Print
          </Button>
          <Button
            variant="danger-soft"
            size="sm"
            loading={deleting}
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={handleDelete}
            aria-label="Delete report"
          >
            Delete
          </Button>
        </div>
      }
    >
      <div className="space-y-5 max-w-4xl">
        {/* Tabs & Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <InvestigationTabs id={id} />
          <Badge variant={isSample ? "moderate" : isLiveAi ? "brand" : "moderate"} dot mono size="xs">
            {isSample ? "Sample Data" : isLiveAi ? "AI + Checks" : "Checks Only"}
          </Badge>
        </div>

        {/* 1. Clear Dimensional Verdict Card */}
        <section className={cn("rounded-2xl border p-6 sm:p-7 space-y-4 shadow-[var(--shadow-panel)]", verdict.tone)}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 sm:h-24 sm:w-24 shrink-0">
                <Suspense
                  fallback={
                    <span className="inline-flex h-20 w-20 items-center justify-center rounded-2xl bg-surface border border-current/20 shadow-[var(--shadow-card)]">
                      <VerdictIcon className="h-7 w-7" aria-hidden="true" />
                    </span>
                  }
                >
                  <VerdictSeal3D riskLevel={investigation.riskLevel || "unknown"} className="h-20 w-20 sm:h-24 sm:w-24" />
                </Suspense>
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-4xl tracking-tight leading-none">
                  {verdict.label}
                </h2>
                <p className="text-sm font-medium text-ink-secondary">
                  {verdict.summary}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col items-center sm:items-end gap-1.5 shrink-0 font-mono text-xs text-ink-secondary">
              {investigation.riskScore !== null && investigation.riskScore !== undefined && (
                <span className="rounded-full bg-surface border border-border px-3 py-1 font-semibold text-ink tabular-nums">
                  Risk {Math.round(investigation.riskScore)}/100
                </span>
              )}
              <span className="text-[11px] text-ink-muted">
                {CONFIDENCE_LABEL[investigation.confidenceLevel] || "Limited evidence"}
              </span>
            </div>
          </div>
        </section>

        {/* 2. Top 3 Warning Signs */}
        <Card>
          <CardContent className="pt-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-ink">
                Top Warning Signs
              </h3>
              <span className="font-mono text-[11px] text-ink-subtle">
                {warningFindings.length} shown
              </span>
            </div>

            {warningFindings.length === 0 ? (
              <p className="text-xs text-ink-muted py-2">
                No warning signs were flagged in this submission.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {warningFindings.map((f, idx) => {
                  const Icon = iconForWarning(f);
                  const origin = ORIGIN_META[f.origin] || ORIGIN_META.observed;
                  return (
                    <li
                      key={f.id || idx}
                      className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle text-risk-high">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink">{f.title}</p>
                          <p className="text-xs text-ink-muted">
                            {getShortFindingLine(f)}
                          </p>
                        </div>
                      </div>
                      <Badge variant={origin.variant} size="xs" className="shrink-0 hidden sm:inline-flex">
                        {origin.label}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 3. VoiceGuard Transcript (for audio checks) OR Highlighted Suspicious Phrases */}
        {investigation.type === "voice" && investigation.voiceData && (
          <VoiceTranscriptCard voiceData={investigation.voiceData} />
        )}

        <TapToDiscoverText
          text={investigation.submission?.text || investigation.submission?.claim || ""}
          findings={findings}
          urls={investigation.rawSignals?.entities?.urls || []}
        />

        {/* 4. What should you do? */}
        <Card className="border-brand-border/80">
          <CardContent className="pt-5 space-y-3">
            <h3 className="text-sm font-semibold text-ink">
              What should you do?
            </h3>

            <div className="space-y-2">
              {actions.slice(0, 4).map((action, idx) => {
                const checked = Boolean(doneActions[idx]);
                return (
                  <label
                    key={idx}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-3.5 py-2.5 cursor-pointer transition-colors",
                      checked
                        ? "border-risk-low-border bg-risk-low-bg/40"
                        : idx === 0
                        ? "border-brand bg-brand-soft/45"
                        : "border-border bg-surface-subtle/40 hover:bg-surface-subtle"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setDoneActions((prev) => ({ ...prev, [idx]: !prev[idx] }))
                      }
                      className="mt-1 h-4 w-4 rounded accent-brand shrink-0 cursor-pointer"
                    />
                    <span
                      className={cn(
                        "text-sm font-medium",
                        checked ? "line-through text-ink-muted" : "text-ink"
                      )}
                    >
                      {action.title}
                    </span>
                  </label>
                );
              })}
            </div>

            {isIndiaFraudRelevant && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-4 py-2.5 text-xs">
                <span className="inline-flex items-center gap-2 text-risk-high font-medium">
                  <PhoneCall className="h-4 w-4 shrink-0" />
                  India cyber fraud helpline: <strong className="font-mono">1930</strong>
                </span>
                <a href="https://cybercrime.gov.in/" target="_blank" rel="noopener noreferrer">
                  <Button variant="danger" size="sm" rightIcon={<ExternalLink className="h-3 w-3" />}>
                    cybercrime.gov.in
                  </Button>
                </a>
              </div>
            )}
          </CardContent>
        </Card>

        {/* 5. Clear Links to Evidence Trail & Trust Graph */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 print:hidden">
          <Link
            to={`/investigations/${id}/evidence`}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 hover:border-brand-border hover:bg-brand-soft/30 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <FileSearch className="h-4 w-4 text-brand shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Evidence Trail</p>
                <p className="font-mono text-[11px] text-ink-muted">
                  {claims.length} claims · {sources.length} source(s)
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-subtle group-hover:text-brand shrink-0" />
          </Link>

          <Link
            to={`/investigations/${id}/graph`}
            className="group flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 hover:border-brand-border hover:bg-brand-soft/30 transition-colors"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Network className="h-4 w-4 text-brand shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-ink">Trust Graph</p>
                <p className="font-mono text-[11px] text-ink-muted">
                  {(investigation.graphNodes || []).length} connected nodes
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 text-ink-subtle group-hover:text-brand shrink-0" />
          </Link>
        </div>

        {/* 6. Detailed Technical Information (collapsed by default) */}
        <Card variant="subtle">
          <details className="group">
            <summary className="flex items-center justify-between gap-2 px-5 py-3.5 cursor-pointer text-xs font-semibold text-ink-secondary hover:text-ink list-none">
              <span>Technical details &amp; limitations</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-5 pb-5 pt-2 border-t border-border space-y-4 text-xs text-ink-secondary">
              {investigation.summary?.explanation && (
                <p className="leading-relaxed">{investigation.summary.explanation}</p>
              )}

              {investigation.confidenceRationale && (
                <p className="text-ink-muted">
                  <strong className="text-ink">Confidence note:</strong>{" "}
                  {investigation.confidenceRationale}
                </p>
              )}

              {findings.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                    All findings ({findings.length})
                  </p>
                  <ul className="space-y-1.5">
                    {findings.map((f, idx) => {
                      const origin = ORIGIN_META[f.origin] || ORIGIN_META.observed;
                      return (
                        <li
                          key={f.id || idx}
                          className="rounded-lg border border-border bg-surface p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ink">{f.title}</span>
                            <Badge variant={origin.variant} size="xs">
                              {origin.label}
                            </Badge>
                          </div>
                          <p className="text-ink-muted">{f.summary}</p>
                          {f.evidence && (
                            <pre className="whitespace-pre-wrap break-words font-mono text-[10.5px] text-ink-secondary bg-surface-subtle rounded px-2 py-1">
                              {f.evidence}
                            </pre>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              {unknowns.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                    Not verified
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-ink-muted">
                    {unknowns.map((u, i) => (
                      <li key={i}>{u}</li>
                    ))}
                  </ul>
                </div>
              )}

              {investigation.submission?.file?.sha256 && (
                <p className="font-mono text-[10.5px] text-ink-subtle break-all">
                  File: {investigation.submission.file.originalName} ({investigation.submission.file.mimeType}) · SHA-256: {investigation.submission.file.sha256}
                </p>
              )}
            </div>
          </details>
        </Card>

        <div className="flex justify-start print:hidden">
          <Link to="/investigate">
            <Button variant="ink" size="sm" pill leftIcon={<Plus className="h-3.5 w-3.5" />}>
              New Investigation
            </Button>
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
