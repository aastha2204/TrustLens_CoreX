import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  FileQuestion,
  FileSearch,
  FileText,
  Image,
  Link2,
  Loader2,
  MessageSquareText,
  Mic,
  Network,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { Badge, Button, Card, Input, Select } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const TYPE_META = {
  message: { label: "Message", Icon: MessageSquareText, tile: "bg-surface-subtle text-ink border-border" },
  url: { label: "URL", Icon: Link2, tile: "bg-evidence-bg text-evidence border-evidence-border" },
  image: { label: "Image", Icon: Image, tile: "bg-surface-subtle text-ink-secondary border-border" },
  document: { label: "Document", Icon: FileText, tile: "bg-surface-subtle text-ink-secondary border-border" },
  claim: { label: "Claim", Icon: FileQuestion, tile: "bg-risk-moderate-bg text-risk-moderate border-risk-moderate-border" },
  voice: { label: "Voice", Icon: Mic, tile: "bg-[#0F172A] text-cyan-300 border-teal-500/40" },
};

const RISK_META = {
  critical: { variant: "critical", label: "Dangerous", dot: "bg-risk-critical", group: "dangerous" },
  high: { variant: "high", label: "Dangerous", dot: "bg-risk-high", group: "dangerous" },
  moderate: { variant: "moderate", label: "Suspicious", dot: "bg-risk-moderate", group: "suspicious" },
  low: { variant: "low", label: "Safe", dot: "bg-risk-low", group: "safe" },
  unknown: { variant: "neutral", label: "Unverified", dot: "bg-ink-subtle", group: "unverified" },
};

const RISK_FILTERS = [
  { key: "all", label: "All" },
  { key: "dangerous", label: "Dangerous" },
  { key: "suspicious", label: "Suspicious" },
  { key: "safe", label: "Safe" },
];

const TYPE_FILTERS = [
  { key: "all", label: "All types" },
  { key: "message", label: "Message" },
  { key: "url", label: "URL" },
  { key: "image", label: "Image" },
  { key: "document", label: "Document" },
  { key: "voice", label: "Voice" },
  { key: "claim", label: "Claim" },
];

function formatDateGroup(iso) {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((today - target) / 86400000);
  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function HistoryPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [allItems, setAllItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [riskFilter, setRiskFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        if (typeFilter !== "all") params.set("type", typeFilter);
        params.set("sort", sort);

        const data = await apiRequest(`/api/investigations?${params.toString()}`);
        if (active) setAllItems(data.investigations || []);
      } catch (err) {
        if (active) setError(err.message || "Could not load case archive.");
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [search, typeFilter, sort]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleDelete = async (id, title) => {
    if (!window.confirm(`Delete case "${title}"? Saved Trust Receipts remain preserved.`)) return;
    try {
      await apiRequest(`/api/investigations/${id}`, { method: "DELETE" });
      setAllItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err.message || "Could not delete investigation.");
    }
  };

  // Real counts derived strictly from loaded database records
  const overview = useMemo(() => {
    let dangerous = 0;
    let suspicious = 0;
    let safe = 0;
    allItems.forEach((item) => {
      const g = (RISK_META[item.riskLevel] || RISK_META.unknown).group;
      if (g === "dangerous") dangerous++;
      else if (g === "suspicious") suspicious++;
      else if (g === "safe") safe++;
    });
    return { total: allItems.length, dangerous, suspicious, safe };
  }, [allItems]);

  const visibleItems = useMemo(() => {
    if (riskFilter === "all") return allItems;
    return allItems.filter(
      (item) => (RISK_META[item.riskLevel] || RISK_META.unknown).group === riskFilter
    );
  }, [allItems, riskFilter]);

  // Group chronologically into timeline buckets
  const grouped = useMemo(() => {
    const map = new Map();
    visibleItems.forEach((item) => {
      const key = formatDateGroup(item.createdAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(item);
    });
    return [...map.entries()];
  }, [visibleItems]);

  const hasFilters = search.trim() || typeFilter !== "all" || riskFilter !== "all";
  const pct = (n) => (overview.total > 0 ? `${Math.round((n / overview.total) * 100)}%` : "0%");

  return (
    <AppShell
      title="Investigation Case Archive"
      subtitle="Search, filter, and revisit every investigation"
      user={user}
      onLogout={handleLogout}
      headerActions={
        <Link to="/investigate">
          <Button variant="ink" size="sm" pill leftIcon={<Plus className="h-3.5 w-3.5" />}>
            New Investigation
          </Button>
        </Link>
      }
    >
      <div className="space-y-5">
        {/* A. Visual Investigation Overview */}
        <Card padding="md" className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="flex items-center gap-3 rounded-xl bg-surface-subtle/70 px-3.5 py-2.5">
              <ShieldCheck className="h-4 w-4 text-ink shrink-0" />
              <div>
                <p className="font-mono text-lg font-semibold text-ink tabular-nums leading-none">{overview.total}</p>
                <p className="text-[11px] text-ink-muted mt-1">Total</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-risk-high-bg/70 px-3.5 py-2.5">
              <ShieldAlert className="h-4 w-4 text-risk-high shrink-0" />
              <div>
                <p className="font-mono text-lg font-semibold text-risk-high tabular-nums leading-none">{overview.dangerous}</p>
                <p className="text-[11px] text-ink-muted mt-1">Dangerous</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-risk-moderate-bg/70 px-3.5 py-2.5">
              <AlertTriangle className="h-4 w-4 text-risk-moderate shrink-0" />
              <div>
                <p className="font-mono text-lg font-semibold text-risk-moderate tabular-nums leading-none">{overview.suspicious}</p>
                <p className="text-[11px] text-ink-muted mt-1">Suspicious</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-xl bg-risk-low-bg/70 px-3.5 py-2.5">
              <ShieldCheck className="h-4 w-4 text-risk-low shrink-0" />
              <div>
                <p className="font-mono text-lg font-semibold text-risk-low tabular-nums leading-none">{overview.safe}</p>
                <p className="text-[11px] text-ink-muted mt-1">Safe</p>
              </div>
            </div>
          </div>

          {overview.total > 0 && (
            <div className="flex h-2 w-full rounded-full overflow-hidden bg-surface-muted gap-px">
              {overview.dangerous > 0 && <div className="bg-risk-high" style={{ width: pct(overview.dangerous) }} />}
              {overview.suspicious > 0 && <div className="bg-risk-moderate" style={{ width: pct(overview.suspicious) }} />}
              {overview.safe > 0 && <div className="bg-risk-low" style={{ width: pct(overview.safe) }} />}
            </div>
          )}
        </Card>

        {/* D. Smart Pill Filters + Search + Sort */}
        <Card padding="sm" className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <Input
                placeholder="Search case title, URL, message, or claim..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="h-4 w-4" />}
              />
            </div>
            <div className="sm:w-44">
              <Select
                aria-label="Sort cases"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="risk_desc">Highest risk</option>
              </Select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {RISK_FILTERS.map((rf) => (
              <button
                key={rf.key}
                type="button"
                onClick={() => setRiskFilter(rf.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  riskFilter === rf.key
                    ? "bg-ink text-white border-ink"
                    : "bg-surface text-ink-secondary border-border hover:bg-surface-subtle"
                )}
              >
                {rf.label}
              </button>
            ))}
            <span className="h-4 w-px bg-border mx-1 hidden sm:inline-block" />
            {TYPE_FILTERS.map((tf) => (
              <button
                key={tf.key}
                type="button"
                onClick={() => setTypeFilter(tf.key)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                  typeFilter === tf.key
                    ? "bg-brand text-white border-brand"
                    : "bg-surface-subtle text-ink-secondary border-border hover:bg-surface-muted"
                )}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </Card>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-4 py-3 text-xs text-risk-high"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* B & C. Chronological Visual Timeline OR E. Illustrated Empty State */}
        {loading ? (
          <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
            Loading case archive...
          </div>
        ) : visibleItems.length === 0 ? (
          <Card padding="lg" className="text-center space-y-4 py-14">
            {/* Minimal custom archive radar illustration */}
            <svg width="88" height="88" viewBox="0 0 88 88" className="mx-auto" aria-hidden="true">
              <circle cx="44" cy="44" r="38" fill="#F1F2EF" stroke="#CBD3CF" strokeDasharray="4 4" />
              <circle cx="44" cy="44" r="24" fill="#FFFFFF" stroke="#E2E6E4" />
              <path d="M44 44 L62 28" stroke="#0F766E" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="44" cy="44" r="5" fill="#0F172A" />
              <circle cx="62" cy="28" r="3.5" fill="#14B8A6" />
            </svg>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-ink">
                {hasFilters ? "No matching cases" : "Your case archive is empty"}
              </h3>
              <p className="text-xs text-ink-muted max-w-xs mx-auto">
                {hasFilters
                  ? "Clear filters to view all archived investigations."
                  : "Every check you run will appear here on a visual timeline."}
              </p>
            </div>
            <div className="flex justify-center gap-2">
              {hasFilters ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setSearch("");
                    setTypeFilter("all");
                    setRiskFilter("all");
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link to="/investigate">
                  <Button variant="ink" size="sm" pill leftIcon={<Plus className="h-3.5 w-3.5" />}>
                    Start Investigation
                  </Button>
                </Link>
              )}
            </div>
          </Card>
        ) : (
          <div className="space-y-6">
            {grouped.map(([dateLabel, items]) => (
              <section key={dateLabel} className="space-y-2.5">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted pl-1">
                  {dateLabel}
                </h3>

                <div className="relative pl-6 space-y-2.5">
                  {/* Connecting vertical timeline line */}
                  <div className="absolute left-[9px] top-3 bottom-3 w-px bg-border-strong" aria-hidden="true" />

                  {items.map((item) => {
                    const risk = RISK_META[item.riskLevel] || RISK_META.unknown;
                    const typeInfo = TYPE_META[item.type] || TYPE_META.message;
                    const TypeIcon = typeInfo.Icon;

                    return (
                      <div key={item.id} className="group relative">
                        {/* Dimensional glowing timeline verdict dot */}
                        <span
                          className={cn(
                            "absolute -left-6 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full ring-4 ring-canvas shadow-sm transition-transform group-hover:scale-125",
                            risk.dot
                          )}
                          aria-hidden="true"
                        />

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-4 py-3.5 shadow-[var(--shadow-card)] hover:border-brand-border tl-depth-card">
                          <div className="flex items-center gap-3 min-w-0">
                            <span
                              className={cn(
                                "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                                typeInfo.tile
                              )}
                            >
                              <TypeIcon className="h-4.5 w-4.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <Link
                                to={`/investigations/${item.id}`}
                                className="block truncate text-sm font-semibold text-ink group-hover:text-brand transition-colors"
                              >
                                {item.title}
                              </Link>
                              <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-ink-subtle mt-0.5">
                                <span>{typeInfo.label}</span>
                                <span>·</span>
                                <span>{new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                                <span className="hidden md:inline group-hover:inline">
                                  · {item.confidenceLevel} confidence
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 pl-13 sm:pl-0">
                            <Badge variant={risk.variant} size="xs" dot mono={item.riskScore !== null}>
                              {risk.label}
                              {item.riskScore !== null ? ` · ${item.riskScore}` : ""}
                            </Badge>
                            {(item.analysisMode === "demo_sample" || item.isSampleData) && (
                              <Badge variant="outline" size="xs" mono>
                                Sample
                              </Badge>
                            )}

                            <div className="flex items-center gap-1 sm:opacity-60 sm:group-hover:opacity-100 transition-opacity">
                              <Link
                                to={`/investigations/${item.id}/evidence`}
                                title="Evidence Trail"
                                aria-label="Evidence Trail"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary hover:bg-surface-subtle"
                              >
                                <FileSearch className="h-3.5 w-3.5" />
                              </Link>
                              <Link
                                to={`/investigations/${item.id}/graph`}
                                title="Trust Graph"
                                aria-label="Trust Graph"
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-surface text-ink-secondary hover:bg-surface-subtle"
                              >
                                <Network className="h-3.5 w-3.5" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id, item.title)}
                                title="Delete case"
                                aria-label={`Delete ${item.title}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-risk-high-bg hover:text-risk-high"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <Link to={`/investigations/${item.id}`}>
                              <Button variant="secondary" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                                Open
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
