import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileInput,
  Loader2,
  Mic,
  MinusCircle,
  SearchCheck,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { Badge, Button, Card, CardContent } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const ScannerOrb3D = lazy(() => import("../components/three/ScannerOrb3D.jsx"));

const STAGE_UI = {
  completed: { badge: "low", label: "Done", Icon: CheckCircle2, iconClass: "text-risk-low" },
  running: { badge: "external", label: "Running", Icon: Loader2, iconClass: "text-evidence animate-spin" },
  skipped: { badge: "neutral", label: "Skipped", Icon: MinusCircle, iconClass: "text-ink-subtle" },
  failed: { badge: "high", label: "Failed", Icon: XCircle, iconClass: "text-risk-high" },
  pending: { badge: "outline", label: "Waiting", Icon: MinusCircle, iconClass: "text-border-strong" },
};

function deriveJourney(stages = [], status = "analyzing") {
  const byKey = Object.fromEntries(stages.map((s) => [s.key, s]));
  const isDone = (keys) =>
    keys.every((k) => ["completed", "skipped"].includes(byKey[k]?.status));
  const isRunning = (keys) => keys.some((k) => byKey[k]?.status === "running");
  const isFailed = (keys) => keys.some((k) => byKey[k]?.status === "failed");

  const checkingState = isFailed(["validate", "media"])
    ? "failed"
    : isDone(["validate", "media"])
    ? "completed"
    : isRunning(["validate", "media"])
    ? "running"
    : "pending";

  const warningState = isFailed(["text", "url"])
    ? "failed"
    : isDone(["text", "url"])
    ? "completed"
    : isRunning(["text", "url"])
    ? "running"
    : "pending";

  const resultState =
    status === "completed"
      ? "completed"
      : status === "failed"
      ? "failed"
      : isRunning(["ai", "synthesis"])
      ? "running"
      : "pending";

  return [
    { key: "submitted", label: "Submitted", icon: FileInput, status: checkingState === "failed" ? "failed" : "completed" },
    { key: "analysing", label: "Analysing", icon: SearchCheck, status: warningState },
    { key: "findings", label: "Findings", icon: AlertTriangle, status: isRunning(["ai"]) ? "running" : isDone(["ai"]) ? "completed" : "pending" },
    { key: "result", label: "Result", icon: ShieldCheck, status: resultState },
  ];
}

export function AnalysisProgressPage() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [investigation, setInvestigation] = useState(null);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    let active = true;
    let timer = null;

    const poll = async () => {
      try {
        const data = await apiRequest(`/api/investigations/${id}`);
        if (!active) return;
        const inv = data.investigation;
        setInvestigation(inv);

        if (inv.status === "completed") {
          timer = setTimeout(() => {
            if (active) navigate(`/investigations/${id}`, { replace: true });
          }, 420);
          return;
        }
        if (inv.status === "failed") return;
        timer = setTimeout(poll, 700);
      } catch (err) {
        if (active) setError(err.message || "Could not check status.");
      }
    };

    poll();
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, [id, navigate]);

  const stages = investigation?.pipelineStages || [];
  const status = investigation?.status || "analyzing";
  const isVoice = investigation?.type === "voice";
  const journey = deriveJourney(stages, status);
  const activeStage = stages.find((s) => s.status === "running");

  const byKey = Object.fromEntries(stages.map((s) => [s.key, s]));
  const voicePipeline = [
    { key: "media", label: "Audio Input", sub: "Processing audio", icon: Mic, status: byKey.media?.status || "pending" },
    { key: "speech", label: "Speech Recognition", sub: "Transcribing speech", icon: SearchCheck, status: byKey.speech?.status || "pending" },
    { key: "text", label: "Scam Pattern Detection", sub: "Identifying scam tactics", icon: AlertTriangle, status: byKey.text?.status || "pending" },
    { key: "ai", label: "AI Analysis", sub: "Analysing statements", icon: Sparkles, status: byKey.ai?.status || "pending" },
    { key: "synthesis", label: "Final Verdict", sub: "Generating report", icon: ShieldCheck, status: status === "completed" ? "completed" : byKey.synthesis?.status || "pending" },
  ];

  if (isVoice) {
    return (
      <AppShell
        title="VoiceGuard Analysis"
        subtitle="Live audio investigation pipeline"
        user={user}
        onLogout={handleLogout}
      >
        <div className="max-w-4xl mx-auto py-4">
          <div className="relative rounded-2xl border border-teal-500/30 bg-[#0F172A] text-white p-6 sm:p-8 shadow-[0_14px_40px_-14px_rgba(13,148,136,0.4)] overflow-hidden space-y-6">
            {status !== "completed" && status !== "failed" && (
              <div className="absolute top-0 left-0 right-0 h-1 bg-white/10 overflow-hidden">
                <div className="h-full w-1/3 bg-gradient-to-r from-teal-400 to-cyan-300 animate-tl-scan" />
              </div>
            )}

            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-200">
                  <span className={cn("h-1.5 w-1.5 rounded-full bg-cyan-400", status === "analyzing" && "animate-pulse")} />
                  {status === "completed" ? "Analysis complete" : status === "failed" ? "Failed" : "VoiceGuard active"}
                </span>
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                  {investigation?.title || "Inspecting voice recording..."}
                </h2>
                <p className="text-xs text-slate-300">
                  {status === "completed"
                    ? "Opening VoiceGuard report..."
                    : activeStage
                    ? `${activeStage.label}...`
                    : "Waiting for next backend stage..."}
                </p>
              </div>
              <div className="h-20 w-20 shrink-0">
                <Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-cyan-400" />}>
                  <ScannerOrb3D mode="voice" className="h-20 w-20" />
                </Suspense>
              </div>
            </div>

            {/* Connected 5-stage VoiceGuard pipeline */}
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {voicePipeline.map((step, idx) => {
                const Icon = step.icon;
                const isRun = step.status === "running";
                const isDone = step.status === "completed";
                const isSkip = step.status === "skipped";
                const isFail = step.status === "failed";
                return (
                  <div key={step.key} className="relative flex flex-col items-center text-center gap-2">
                    {idx < voicePipeline.length - 1 && (
                      <div
                        className={cn(
                          "hidden sm:block absolute top-6 left-[calc(50%+24px)] right-[calc(-50%+24px)] h-0.5",
                          isDone ? "bg-teal-400" : isRun ? "bg-gradient-to-r from-cyan-400 to-white/15" : "bg-white/15"
                        )}
                      />
                    )}
                    <div
                      className={cn(
                        "relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-2xl border transition-all",
                        isDone && "border-teal-400 bg-teal-500/20 text-teal-200",
                        isRun && "border-cyan-300 bg-cyan-500/20 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.4)]",
                        isFail && "border-rose-400 bg-rose-500/20 text-rose-200",
                        isSkip && "border-amber-400/40 bg-amber-500/10 text-amber-200",
                        !isDone && !isRun && !isFail && !isSkip && "border-white/15 bg-white/5 text-slate-500"
                      )}
                    >
                      {isRun ? (
                        <Loader2 className="h-5 w-5 animate-spin" />
                      ) : isDone ? (
                        <CheckCircle2 className="h-5 w-5" />
                      ) : isFail ? (
                        <XCircle className="h-5 w-5" />
                      ) : (
                        <Icon className="h-5 w-5" />
                      )}
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-white">{step.label}</p>
                      <p className="text-[10.5px] text-slate-400">{step.sub}</p>
                      <p className="font-mono text-[9.5px] uppercase tracking-wider text-teal-300/80">
                        {isSkip ? "skipped" : step.status}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {status === "completed" && (
              <div className="flex justify-end pt-3 border-t border-white/10">
                <Link to={`/investigations/${id}`}>
                  <Button
                    size="sm"
                    rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                    className="bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold border-0"
                  >
                    Open Voice Report
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Scanning"
      subtitle="Live status from the backend"
      user={user}
      onLogout={handleLogout}
    >
      <div className="max-w-2xl mx-auto py-4 space-y-5">
        <Card variant="elevated" className="overflow-hidden">
          {/* Subtle top scanning sweep while running */}
          {status !== "completed" && status !== "failed" && (
            <div className="h-1 w-full bg-surface-muted overflow-hidden">
              <div className="h-full w-1/3 bg-brand rounded-full animate-tl-scan" />
            </div>
          )}

          <CardContent className="pt-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <Badge
                  variant={status === "completed" ? "low" : status === "failed" ? "high" : "external"}
                  dot
                  mono
                  size="xs"
                >
                  {status === "completed"
                    ? "Ready"
                    : status === "failed"
                    ? "Failed"
                    : "Scanning"}
                </Badge>
                <h2 className="font-display text-3xl tracking-tight text-ink">
                  {investigation?.title || "Checking your submission..."}
                </h2>
                <p className="text-xs text-ink-muted">
                  {status === "completed"
                    ? "Opening your visual report..."
                    : status === "failed"
                    ? investigation?.analysisWarning || "Could not complete this check."
                    : activeStage
                    ? activeStage.label
                    : "Reviewing content, signals, and evidence..."}
                </p>
              </div>
              <div className="h-24 w-24 shrink-0 mx-auto sm:mx-0">
                <Suspense fallback={<div className="h-24 w-24 rounded-full border border-brand-border bg-brand-soft/40" />}>
                  <ScannerOrb3D mode={investigation?.type || "auto"} className="h-24 w-24" />
                </Suspense>
              </div>
            </div>

            {/* Clean 4-step connected visual journey */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {journey.map((step) => {
                const Icon = step.icon;
                const ui = STAGE_UI[step.status] || STAGE_UI.pending;
                return (
                  <div
                    key={step.key}
                    className={cn(
                      "rounded-xl border px-3 py-3 flex flex-col items-center text-center gap-1.5 transition-colors",
                      step.status === "completed"
                        ? "border-brand-border bg-brand-soft/50 text-brand-strong"
                        : step.status === "running"
                        ? "border-evidence-border bg-evidence-bg/60 text-evidence"
                        : step.status === "failed"
                        ? "border-risk-high-border bg-risk-high-bg text-risk-high"
                        : "border-border bg-surface-subtle/50 text-ink-subtle"
                    )}
                  >
                    {step.status === "running" ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : step.status === "completed" ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                    <span className="text-xs font-semibold">{step.label}</span>
                    <span className="font-mono text-[10px] opacity-75">{ui.label}</span>
                  </div>
                );
              })}
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-3.5 py-2.5 text-xs text-risk-high"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Technical backend stages tucked neatly behind progressive disclosure */}
            {stages.length > 0 && (
              <details className="group border-t border-border pt-4">
                <summary className="inline-flex items-center gap-1.5 cursor-pointer text-xs font-medium text-ink-muted hover:text-ink list-none">
                  <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180" />
                  Technical pipeline details ({stages.length} checks)
                </summary>
                <ol className="mt-3 space-y-1.5">
                  {stages.map((stage) => {
                    const ui = STAGE_UI[stage.status] || STAGE_UI.pending;
                    const Icon = ui.Icon;
                    return (
                      <li
                        key={stage.key}
                        className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle/40 px-3 py-2 text-xs"
                      >
                        <span className="inline-flex items-center gap-2 min-w-0">
                          <Icon className={`h-3.5 w-3.5 shrink-0 ${ui.iconClass}`} />
                          <span className="font-medium text-ink truncate">{stage.label}</span>
                        </span>
                        <Badge variant={ui.badge} size="xs" mono className="shrink-0">
                          {ui.label}
                        </Badge>
                      </li>
                    );
                  })}
                </ol>
              </details>
            )}

            {status === "failed" && (
              <div className="flex justify-end pt-2 border-t border-border">
                <Link to="/investigate">
                  <Button variant="secondary" size="sm">Try again</Button>
                </Link>
              </div>
            )}

            {status === "completed" && (
              <div className="flex justify-end pt-2 border-t border-border">
                <Link to={`/investigations/${id}`}>
                  <Button variant="ink" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                    Open Report
                  </Button>
                </Link>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
