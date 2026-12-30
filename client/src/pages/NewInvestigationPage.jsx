import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  FileQuestion,
  FileText,
  Image as ImageIcon,
  Info,
  Link2,
  Lock,
  MessageSquareText,
  Mic,
  Sparkles,
  UploadCloud,
  X,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { VoiceGuardPanel } from "../components/voice/VoiceGuardPanel.jsx";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Textarea,
} from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const ScannerOrb3D = lazy(() => import("../components/three/ScannerOrb3D.jsx"));

const MAX_FILE_BYTES = 8 * 1024 * 1024;
const ALLOWED_MIME = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
  "text/plain",
];

const MODES = [
  {
    key: "auto",
    label: "Auto-detect",
    description: "Mix text, URL, or file",
    icon: Sparkles,
  },
  {
    key: "message",
    label: "Suspicious Message",
    description: "SMS, email, or DM",
    icon: MessageSquareText,
  },
  {
    key: "url",
    label: "Suspicious URL",
    description: "Site, login, or shortlink",
    icon: Link2,
  },
  {
    key: "image",
    label: "Image",
    description: "Screenshot or QR code",
    icon: ImageIcon,
  },
  {
    key: "document",
    label: "Document",
    description: "PDF or TXT attachment",
    icon: FileText,
  },
  {
    key: "claim",
    label: "Viral Claim",
    description: "Forward, post, or rumor",
    icon: FileQuestion,
  },
  {
    key: "voice",
    label: "Voice",
    description: "VoiceGuard audio scan",
    icon: Mic,
  },
];

const EXAMPLES = {
  message:
    "URGENT: Your bank account will be suspended within 2 hours. Share your OTP now to keep access at http://verify-bank-kyc.example/login",
  url: "https://paypa1-account-verify.xyz/signin?secure=true",
  claim:
    "Government is giving ₹15,000 today to every student who submits ID proof on a forwarded form before midnight.",
};

export function NewInvestigationPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const fileInputRef = useRef(null);

  const initialMode = MODES.some((m) => m.key === params.get("type"))
    ? params.get("type")
    : "auto";

  const [mode, setMode] = useState(initialMode);
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [claim, setClaim] = useState("");
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);

  const [geminiConfigured, setGeminiConfigured] = useState(null);
  const [maxUploadMb, setMaxUploadMb] = useState(12);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data) => {
        setGeminiConfigured(Boolean(data?.integrations?.geminiConfigured));
        if (data?.integrations?.maxUploadMb) {
          setMaxUploadMb(Number(data.integrations.maxUploadMb));
        }
      })
      .catch(() => setGeminiConfigured(null));
  }, []);

  const handleVoiceAnalyze = async ({ file: audioFile, language }) => {
    setError("");
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("type", "voice");
      formData.append("language", language || "auto");
      formData.append("file", audioFile);

      const data = await apiRequest("/api/investigations", {
        method: "POST",
        body: formData,
      });
      navigate(`/investigations/${data.investigation.id}/analyzing`, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Could not start voice investigation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const acceptFile = (selected) => {
    if (!selected) return;
    setFieldErrors((prev) => ({ ...prev, file: undefined }));
    setError("");

    if (!ALLOWED_MIME.includes(selected.type)) {
      setFieldErrors((prev) => ({
        ...prev,
        file: "Unsupported file type. Upload PNG, JPG, JPEG, WEBP, PDF, or TXT.",
      }));
      return;
    }
    if (selected.size > MAX_FILE_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        file: "File exceeds the 8 MB upload limit.",
      }));
      return;
    }
    setFile(selected);
  };

  const hasContent = Boolean(text.trim() || url.trim() || claim.trim() || file);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setFieldErrors({});

    if (!hasContent) {
      setError("Add a message, URL, claim, or file to start the investigation.");
      return;
    }

    if (url.trim()) {
      try {
        const parsed = new URL(url.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setFieldErrors({ url: "URL must start with http:// or https://." });
          return;
        }
      } catch {
        setFieldErrors({ url: "Enter a full URL starting with http:// or https://." });
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("type", mode);
      if (text.trim()) formData.append("text", text.trim());
      if (url.trim()) formData.append("url", url.trim());
      if (claim.trim()) formData.append("claim", claim.trim());
      if (context.trim()) formData.append("context", context.trim());
      if (file) formData.append("file", file);

      const data = await apiRequest("/api/investigations", {
        method: "POST",
        body: formData,
      });

      navigate(`/investigations/${data.investigation.id}/analyzing`, {
        replace: true,
      });
    } catch (err) {
      setError(err.message || "Could not start investigation.");
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
    } finally {
      setSubmitting(false);
    }
  };

  // Progressive disclosure: show only inputs relevant to the selected mode
  const showText = mode === "auto" || mode === "message";
  const showUrl = mode === "auto" || mode === "url";
  const showClaim = mode === "claim";
  const showFile = mode === "auto" || mode === "image" || mode === "document";

  const fileFormats =
    mode === "image"
      ? ["PNG", "JPG", "JPEG", "WEBP"]
      : mode === "document"
      ? ["PDF", "TXT"]
      : ["PNG", "JPG", "WEBP", "PDF", "TXT"];

  const acceptAttr =
    mode === "image"
      ? ".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
      : mode === "document"
      ? ".pdf,.txt,application/pdf,text/plain"
      : ".png,.jpg,.jpeg,.webp,.pdf,.txt,image/png,image/jpeg,image/webp,application/pdf,text/plain";

  return (
    <AppShell
      title="New Investigation"
      subtitle="Pick what you received and submit it for connected checks"
      user={user}
      onLogout={handleLogout}
    >
      <div className="max-w-4xl space-y-5">
        {/* Compact 3D Mode-Adaptive Scanner Banner */}
        <div className="relative rounded-2xl border border-teal-500/30 tl-spatial-void px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4 overflow-hidden">
          <div className="pointer-events-none absolute inset-0 tl-spatial-grid opacity-25" />
          <div className="relative z-10 space-y-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan-200">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300 animate-pulse" />
              Active scanner · {MODES.find((m) => m.key === mode)?.label}
            </span>
            <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight">
              Submit suspicious content for multi-layered checks
            </h2>
            <p className="text-xs text-slate-300">
              Choose a mode below — the 3D analysis orb adapts to your evidence type.
            </p>
          </div>
          <div className="relative z-10 h-24 w-24 shrink-0">
            <Suspense
              fallback={
                <div className="h-24 w-24 rounded-full border border-teal-400/40 bg-white/5" />
              }
            >
              <ScannerOrb3D mode={mode} className="h-24 w-24" />
            </Suspense>
          </div>
        </div>

        {geminiConfigured === false && (
          <div className="flex items-start gap-2.5 rounded-xl border border-risk-moderate-border bg-risk-moderate-bg px-4 py-2.5 text-xs text-risk-moderate">
            <Info className="h-4 w-4 shrink-0 mt-0.5" />
            <span>
              <strong>Heuristics-only mode:</strong> AI key isn&apos;t set in{" "}
              <span className="font-mono">server/.env</span>. Deterministic URL, text, and
              file checks will still run.
            </span>
          </div>
        )}

        {/* Clear visual mode selector grid */}
        <div
          role="tablist"
          aria-label="Investigation type"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5"
        >
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.key;
            const isVoice = m.key === "voice";

            if (isVoice) {
              return (
                <button
                  key={m.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setMode(m.key);
                    setError("");
                  }}
                  className={cn(
                    "group relative flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-200 overflow-hidden",
                    active
                      ? "bg-[#0B1220] border-cyan-400/80 shadow-[0_0_22px_rgba(34,211,238,0.25)]"
                      : "bg-[#0F172A] border-teal-500/35 hover:border-cyan-400/70 hover:shadow-[0_0_18px_rgba(34,211,238,0.18)]"
                  )}
                >
                  <span className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-teal-400/40 bg-teal-500/15 text-cyan-300">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-1.5">
                      <span className="text-xs sm:text-[13px] font-semibold text-white truncate">
                        {m.label}
                      </span>
                      {/* Subtle animated audio-wave indicator */}
                      <span className="inline-flex items-center gap-[2px] h-3 shrink-0" aria-hidden="true">
                        <span className="w-[2px] h-2 rounded-full bg-cyan-400/85 group-hover:animate-vg-wave" style={{ animationDelay: "0ms" }} />
                        <span className={cn("w-[2px] h-3 rounded-full bg-teal-300", active ? "animate-vg-wave" : "group-hover:animate-vg-wave")} style={{ animationDelay: "180ms" }} />
                        <span className="w-[2px] h-1.5 rounded-full bg-cyan-400/85 group-hover:animate-vg-wave" style={{ animationDelay: "360ms" }} />
                      </span>
                    </span>
                    <span className="block text-[11px] text-teal-200/75 truncate mt-0.5">
                      {m.description}
                    </span>
                  </span>
                </button>
              );
            }

            return (
              <button
                key={m.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(m.key);
                  setError("");
                }}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all duration-150",
                  active
                    ? "border-brand bg-brand-soft/60 shadow-[0_0_0_1px_rgba(15,118,110,0.2)]"
                    : "border-border bg-surface hover:border-brand-border hover:bg-surface-subtle/50"
                )}
              >
                <span
                  className={cn(
                    "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition-colors",
                    active
                      ? "bg-brand text-white border-brand"
                      : "bg-surface-subtle text-ink-secondary border-border"
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-xs sm:text-[13px] font-semibold text-ink truncate">
                    {m.label}
                  </span>
                  <span className="block text-[11px] text-ink-muted truncate mt-0.5">
                    {m.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {mode === "voice" ? (
          <VoiceGuardPanel
            maxUploadMb={maxUploadMb}
            geminiConfigured={geminiConfigured}
            submitting={submitting}
            error={error}
            onAnalyze={handleVoiceAnalyze}
          />
        ) : (
        /* Focused Submission Card */
        <form onSubmit={handleSubmit} noValidate>
          <Card variant="elevated">
            <CardContent className="pt-6 space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 rounded-xl border border-risk-high-border bg-risk-high-bg px-3.5 py-2.5 text-xs text-risk-high"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              {showText && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      Message text
                    </span>
                    <button
                      type="button"
                      onClick={() => setText(EXAMPLES.message)}
                      className="text-[11px] font-medium text-brand-strong hover:text-brand"
                    >
                      Try example
                    </button>
                  </div>
                  <Textarea
                    rows={mode === "message" ? 6 : 4}
                    placeholder="Paste the SMS, email, or WhatsApp message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    error={fieldErrors.text}
                  />
                </div>
              )}

              {showUrl && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      Website URL {mode === "auto" && <span className="text-ink-subtle font-normal">(optional)</span>}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUrl(EXAMPLES.url)}
                      className="text-[11px] font-medium text-brand-strong hover:text-brand"
                    >
                      Try example
                    </button>
                  </div>
                  <Input
                    type="url"
                    mono
                    placeholder="https://example-login-check.com/verify"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    error={fieldErrors.url}
                    leftIcon={<Link2 className="h-4 w-4" />}
                  />
                </div>
              )}

              {showClaim && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      Claim or viral post
                    </span>
                    <button
                      type="button"
                      onClick={() => setClaim(EXAMPLES.claim)}
                      className="text-[11px] font-medium text-brand-strong hover:text-brand"
                    >
                      Try example
                    </button>
                  </div>
                  <Textarea
                    rows={4}
                    placeholder="Enter the exact claim, offer, or rumor to review..."
                    value={claim}
                    onChange={(e) => setClaim(e.target.value)}
                    error={fieldErrors.claim}
                  />
                </div>
              )}

              {showFile && (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      {mode === "image"
                        ? "Upload screenshot or image"
                        : mode === "document"
                        ? "Upload PDF or text document"
                        : "Attach file"}
                      {mode === "auto" && (
                        <span className="text-ink-subtle font-normal ml-1">(optional)</span>
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      {fileFormats.map((fmt) => (
                        <span
                          key={fmt}
                          className="rounded border border-border bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted"
                        >
                          {fmt}
                        </span>
                      ))}
                      <span className="font-mono text-[10px] text-ink-subtle ml-1">
                        ≤ 8 MB
                      </span>
                    </div>
                  </div>

                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragActive(true);
                    }}
                    onDragLeave={() => setDragActive(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragActive(false);
                      acceptFile(e.dataTransfer.files?.[0]);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        fileInputRef.current?.click();
                      }
                    }}
                    className={cn(
                      "flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors cursor-pointer",
                      dragActive
                        ? "border-brand bg-brand-soft/50"
                        : fieldErrors.file
                        ? "border-risk-high bg-risk-high-bg/40"
                        : "border-border-strong bg-surface-subtle/40 hover:border-brand/60 hover:bg-surface-subtle"
                    )}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept={acceptAttr}
                      className="hidden"
                      onChange={(e) => acceptFile(e.target.files?.[0])}
                    />

                    {file ? (
                      <div
                        className="flex items-center justify-between gap-3 w-full max-w-md rounded-xl border border-border bg-surface px-4 py-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="min-w-0 text-left">
                          <p className="truncate text-sm font-medium text-ink">
                            {file.name}
                          </p>
                          <p className="font-mono text-[11px] text-ink-muted">
                            {file.type} · {(file.size / 1024).toFixed(1)} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setFile(null);
                            if (fileInputRef.current) fileInputRef.current.value = "";
                          }}
                          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                          aria-label="Remove file"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <UploadCloud className="h-5 w-5 text-ink-muted" />
                        <p className="mt-1.5 text-sm font-medium text-ink">
                          Drop file here or click to browse
                        </p>
                        <p className="mt-0.5 text-[11px] text-ink-muted">
                          Inspected in memory only — never written to disk or executed.
                        </p>
                      </>
                    )}
                  </div>

                  {fieldErrors.file && (
                    <p role="alert" className="text-xs text-risk-high">
                      {fieldErrors.file}
                    </p>
                  )}
                </div>
              )}

              {/* Collapsible optional context */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowContext((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                >
                  {showContext ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                  {showContext ? "Hide optional context" : "Add optional context (where you received it)"}
                </button>
                {showContext && (
                  <div className="mt-2.5">
                    <Input
                      placeholder="e.g., Unexpected SMS claiming to be my bank"
                      value={context}
                      onChange={(e) => setContext(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {/* Action bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-border">
                <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                  <Lock className="h-3.5 w-3.5 text-brand shrink-0" />
                  <span>SSRF-guarded URL checks · server-side AI key only</span>
                </div>

                <Button
                  type="submit"
                  variant="ink"
                  size="lg"
                  disabled={!hasContent || submitting}
                  loading={submitting}
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="shrink-0"
                >
                  Analyze now
                </Button>
              </div>
            </CardContent>
          </Card>
        </form>
        )}

        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-subtle">
          <Badge variant="observed" size="xs" dot>
            Observed in submission
          </Badge>
          <Badge variant="external" size="xs" dot>
            External evidence (when available)
          </Badge>
          <Badge variant="inference" size="xs" dot>
            {geminiConfigured ? "AI interpretation ready" : "AI unavailable (heuristics only)"}
          </Badge>
        </div>
      </div>
    </AppShell>
  );
}
