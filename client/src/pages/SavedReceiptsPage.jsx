import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Check,
  Copy,
  ExternalLink,
  FileCheck2,
  Globe,
  Loader2,
  Lock,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { Badge, Button, Card, Input } from "../components/ui/index.js";
import { Tilt3D } from "../components/three/Tilt3D.jsx";

const RISK_BADGE = {
  low: { variant: "low", label: "Low Risk" },
  moderate: { variant: "moderate", label: "Moderate Risk" },
  high: { variant: "high", label: "High Risk" },
  critical: { variant: "critical", label: "Critical Risk" },
  unknown: { variant: "neutral", label: "Unverified" },
};

export function SavedReceiptsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const loadReceipts = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await apiRequest("/api/receipts");
      setReceipts(data.receipts || []);
    } catch (err) {
      setError(err.message || "Could not load saved Trust Receipts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const handleCopyShare = async (receipt) => {
    const shareUrl = `${window.location.origin}/shared/${receipt.shareToken}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedId(receipt.id);
      setTimeout(() => setCopiedId((prev) => (prev === receipt.id ? null : prev)), 2000);
    } catch {
      window.prompt("Copy share link:", shareUrl);
    }
  };

  const handleTogglePublic = async (receipt) => {
    try {
      const data = await apiRequest(`/api/receipts/${receipt.id}/share`, {
        method: "PATCH",
        body: { isPublic: !receipt.isPublic },
      });
      setReceipts((prev) =>
        prev.map((r) => (r.id === receipt.id ? data.receipt : r))
      );
    } catch (err) {
      setError(err.message || "Could not update sharing setting.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this saved Trust Receipt?")) return;
    try {
      await apiRequest(`/api/receipts/${id}`, { method: "DELETE" });
      setReceipts((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message || "Could not delete receipt.");
    }
  };

  const filtered = receipts.filter((r) =>
    r.title.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <AppShell
      title="Saved Trust Receipts"
      subtitle="Frozen, shareable evidence snapshots from your investigations"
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
        <div className="max-w-md">
          <Input
            placeholder="Search saved receipts..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            leftIcon={<Search className="h-4 w-4" />}
          />
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-risk-high-border bg-risk-high-bg px-4 py-3 text-xs text-risk-high"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-brand" />
            Loading saved receipts...
          </div>
        ) : filtered.length === 0 ? (
          <Card padding="lg" className="text-center space-y-3 py-14">
            <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-subtle border border-border text-ink-muted">
              <FileCheck2 className="h-5 w-5" />
            </span>
            <h3 className="text-sm font-semibold text-ink">
              {search ? "No matching receipts" : "No Trust Receipts saved yet"}
            </h3>
            <p className="text-xs text-ink-muted max-w-sm mx-auto leading-relaxed">
              Open any completed investigation report and click{" "}
              <strong className="text-ink-secondary">Save Trust Receipt</strong> to keep a
              printable, shareable snapshot that omits your private account details.
            </p>
            <div className="pt-2">
              <Link to="/history">
                <Button variant="secondary" size="sm">
                  Browse History
                </Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((receipt) => {
              const risk = RISK_BADGE[receipt.riskLevel] || RISK_BADGE.unknown;
              const isCopied = copiedId === receipt.id;
              return (
                <Tilt3D key={receipt.id} maxTilt={4} className="rounded-2xl h-full">
                <Card padding="md" className="flex flex-col justify-between gap-4 h-full">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <Badge variant={risk.variant} size="xs" dot>
                          {risk.label}
                          {receipt.riskScore !== null ? ` · ${receipt.riskScore}` : ""}
                        </Badge>
                        {(receipt.analysisMode === "demo_sample" || receipt.isSampleData) && (
                          <Badge variant="outline" size="xs" mono>
                            Sample
                          </Badge>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleTogglePublic(receipt)}
                        className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[10px] text-ink-secondary hover:bg-surface-muted transition-colors"
                        title={
                          receipt.isPublic
                            ? "Anyone with the share link can view a sanitized copy (click to make private)"
                            : "Only you can view this receipt (click to enable a sanitized share link)"
                        }
                      >
                        {receipt.isPublic ? (
                          <>
                            <Globe className="h-3 w-3 text-brand" />
                            Public link ON
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3 text-ink-subtle" />
                            Private
                          </>
                        )}
                      </button>
                    </div>

                    <Link
                      to={`/receipts/${receipt.id}`}
                      className="block text-sm font-semibold text-ink hover:text-brand transition-colors line-clamp-2"
                    >
                      {receipt.title}
                    </Link>

                    <p className="font-mono text-[11px] text-ink-subtle">
                      {receipt.type.toUpperCase()} · Saved{" "}
                      {new Date(receipt.createdAt).toLocaleDateString()} · Ref{" "}
                      {receipt.shareToken.slice(0, 8)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-border">
                    <div className="flex items-center gap-2">
                      <Link to={`/receipts/${receipt.id}`}>
                        <Button variant="ink" size="sm">
                          Open
                        </Button>
                      </Link>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={!receipt.isPublic}
                        leftIcon={
                          isCopied ? (
                            <Check className="h-3.5 w-3.5 text-risk-low" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )
                        }
                        onClick={() => handleCopyShare(receipt)}
                      >
                        {isCopied ? "Copied" : "Share Link"}
                      </Button>
                    </div>
                    <div className="flex items-center gap-1">
                      {receipt.isPublic && (
                        <a
                          href={`/shared/${receipt.shareToken}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle hover:text-ink"
                          title="Open public view"
                          aria-label="Open public view"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(receipt.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-muted hover:bg-risk-high-bg hover:text-risk-high"
                        title="Delete receipt"
                        aria-label="Delete receipt"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </Card>
                </Tilt3D>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}
