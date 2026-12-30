import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FileQuestion,
  FileText,
  Image,
  Link2,
  MessageSquareText,
  Mic,
  Plus,
  RefreshCw,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { CommandCentre } from "../components/dashboard/intel/CommandCentre.jsx";
import { SpotTheScamGame } from "../components/dashboard/SpotTheScamGame.jsx";
import { Button, Card, Gauge } from "../components/ui/index.js";

const QUICK_ACTIONS = [
  { type: "message", label: "Message", icon: MessageSquareText },
  { type: "url", label: "URL", icon: Link2 },
  { type: "image", label: "Image", icon: Image },
  { type: "document", label: "Document", icon: FileText },
  { type: "claim", label: "Claim", icon: FileQuestion },
  { type: "voice", label: "Voice", icon: Mic },
];

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [summary, setSummary] = useState({
    stats: { total: 0, suspicious: 0, unverified: 0, savedReceipts: 0 },
    timeline: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchSummary = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/dashboard/summary");
      setSummary({
        stats: data.stats || { total: 0, suspicious: 0, unverified: 0, savedReceipts: 0 },
        timeline: data.timeline || [],
      });
    } catch (err) {
      setError(err.message || "Unable to load dashboard summary.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSummary();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const firstName = (user?.name || "there").split(" ")[0];
  const { total, suspicious, unverified } = summary.stats;
  const lowerRisk = Math.max(0, total - suspicious - unverified);
  const suspiciousPct = total > 0 ? Math.round((suspicious / total) * 100) : 0;
  const unverifiedPct = total > 0 ? Math.round((unverified / total) * 100) : 0;
  const lowerPct = total > 0 ? Math.max(0, 100 - suspiciousPct - unverifiedPct) : 0;

  return (
    <AppShell
      title="Dashboard"
      subtitle="Overview of your digital trust investigations"
      user={user}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        {/* Compact Welcome Strip */}
        <section className="rounded-2xl border border-border bg-surface bg-subtle-mesh px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1">
              <h2 className="font-display text-3xl tracking-tight text-ink leading-tight">
                Welcome back, <span className="italic text-brand-strong">{firstName}.</span>
              </h2>
              <p className="text-xs sm:text-sm text-ink-muted">
                Check messages, links, files, claims, or voice recordings.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link to="/investigate">
                <Button variant="primary" size="md" leftIcon={<Plus className="h-4 w-4" />}>
                  New Investigation
                </Button>
              </Link>
              <Link to="/safety-guide">
                <Button variant="secondary" size="md">Safety Guide</Button>
              </Link>
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-border/80 flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle mr-1">
              Quick start:
            </span>
            {QUICK_ACTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.type}
                  to={`/investigate?type=${item.type}`}
                  className={
                    item.type === "voice"
                      ? "inline-flex items-center gap-1.5 rounded-full border border-teal-500/40 bg-[#0F172A] px-3 py-1.5 text-xs font-medium text-cyan-200 hover:border-cyan-400 transition-colors"
                      : "inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:border-brand-border hover:bg-brand-soft/40 hover:text-brand-strong transition-colors"
                  }
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-risk-high-border bg-risk-high-bg px-4 py-3 text-xs text-risk-high"
          >
            <span>{error}</span>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={fetchSummary}
            >
              Retry
            </Button>
          </div>
        )}

        {/* Cyber Threat Intelligence — Radar & Scam of the Day Hero + Risk Pulse & Map */}
        <CommandCentre timeline={summary.timeline} loading={loading} />

        {/* Balanced Risk Distribution Summary */}
        <section>
          <Card padding="md" className="flex flex-col sm:flex-row items-center gap-6">
            <Gauge
              score={total > 0 ? suspiciousPct : null}
              level={total === 0 ? "insufficient" : suspiciousPct >= 60 ? "high" : suspiciousPct >= 30 ? "moderate" : "low"}
              caption={total === 0 ? "No Data" : "High/Crit"}
              size={104}
              strokeWidth={8}
              label={total === 0 ? "Awaiting first scan" : `${suspicious} of ${total} flagged`}
            />
            <div className="flex-1 w-full space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink-subtle">
                  Risk Distribution
                </span>
                <Link to="/history" className="text-[11px] font-medium text-brand-strong hover:text-brand">
                  View Case Archive →
                </Link>
              </div>
              <div className="flex h-2.5 w-full rounded-full overflow-hidden bg-surface-muted gap-px">
                {suspiciousPct > 0 && <div className="bg-risk-high" style={{ width: `${suspiciousPct}%` }} />}
                {unverifiedPct > 0 && <div className="bg-risk-moderate" style={{ width: `${unverifiedPct}%` }} />}
                {lowerPct > 0 && <div className="bg-risk-low" style={{ width: `${lowerPct}%` }} />}
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[11.5px] font-mono text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-risk-high" />
                  {suspicious} High / Critical
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-risk-moderate" />
                  {unverified} Caution / Unverified
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-risk-low" />
                  {lowerRisk} Low Risk
                </span>
              </div>
            </div>
          </Card>
        </section>

        {/* Independent Light-Themed Mini-Game Section */}
        <SpotTheScamGame />
      </div>
    </AppShell>
  );
}
