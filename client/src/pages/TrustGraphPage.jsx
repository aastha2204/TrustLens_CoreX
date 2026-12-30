import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AlertCircle, ArrowLeft, ExternalLink, Loader2, Network } from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { InvestigationTabs } from "../components/investigation/InvestigationTabs.jsx";
import { TrustGraphCanvas } from "../components/investigation/TrustGraphCanvas.jsx";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const TrustGraph3D = lazy(() => import("../components/three/TrustGraph3D.jsx"));

const ALL_KINDS = [
  { key: "submission", label: "Submission" },
  { key: "domain", label: "Domains" },
  { key: "source", label: "Sources" },
  { key: "claim", label: "Claims" },
  { key: "signal", label: "Signals" },
  { key: "entity", label: "Entities" },
];

const RISK_BADGE = {
  critical: "critical",
  high: "high",
  moderate: "moderate",
  low: "low",
  neutral: "neutral",
};

export function TrustGraphPage() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedNode, setSelectedNode] = useState(null);
  const [visibleKinds, setVisibleKinds] = useState(() => new Set(ALL_KINDS.map((k) => k.key)));
  const [showEdgeLabels, setShowEdgeLabels] = useState(true);
  const [viewMode, setViewMode] = useState("3d");

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/investigations/${id}`)
      .then((data) => {
        if (!active) return;
        setInvestigation(data.investigation);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load Trust Graph.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Combine persisted graphNodes/graphEdges with real retrieved external sources (never fictional links)
  const { nodes, edges } = useMemo(() => {
    if (!investigation) return { nodes: [], edges: [] };
    const baseNodes = [...(investigation.graphNodes || [])];
    const baseEdges = [...(investigation.graphEdges || [])];
    const rootId = baseNodes.find((n) => n.kind === "submission")?.id;

    (investigation.sources || []).forEach((src, idx) => {
      const srcId = `src-${idx}`;
      if (!baseNodes.some((n) => n.id === srcId)) {
        baseNodes.push({
          id: srcId,
          label: src.label || src.url || `Source ${idx + 1}`,
          kind: "source",
          risk: "low",
          detail: src.note || src.url || "",
          url: src.url || null,
        });
        if (rootId) {
          baseEdges.push({ from: rootId, to: srcId, label: "probed_source" });
        }
      }
    });

    return { nodes: baseNodes, edges: baseEdges };
  }, [investigation]);

  useEffect(() => {
    if (!selectedNode && nodes.length > 0) {
      setSelectedNode(nodes[0]);
    }
  }, [nodes, selectedNode]);

  const toggleKind = (kind) => {
    setVisibleKinds((prev) => {
      const next = new Set(prev);
      if (kind === "submission") return next; // Keep central anchor visible
      if (next.has(kind)) next.delete(kind);
      else next.add(kind);
      return next;
    });
  };

  const connectedNeighbors = useMemo(() => {
    if (!selectedNode) return [];
    const ids = new Set();
    edges.forEach((e) => {
      if (e.from === selectedNode.id) ids.add(e.to);
      if (e.to === selectedNode.id) ids.add(e.from);
    });
    return nodes.filter((n) => ids.has(n.id));
  }, [selectedNode, nodes, edges]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <AppShell title="Trust Graph" user={user} onLogout={handleLogout}>
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Building Trust Graph from investigation records...
        </div>
      </AppShell>
    );
  }

  if (error || !investigation) {
    return (
      <AppShell title="Trust Graph" user={user} onLogout={handleLogout}>
        <Card padding="lg" className="max-w-xl space-y-4">
          <div className="flex items-center gap-2 text-risk-high">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-base font-semibold">Trust Graph unavailable</h2>
          </div>
          <p className="text-sm text-ink-muted">{error || "Investigation not found."}</p>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Dashboard
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Trust Graph"
      subtitle="Connected entities, claims, signals, and probed sources from this investigation"
      user={user}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <InvestigationTabs id={id} />
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-border bg-surface p-0.5 shadow-xs">
              {[{ key: "3d", label: "3D Space" }, { key: "2d", label: "2D Map" }].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setViewMode(m.key)}
                  className={cn(
                    "rounded-full px-3 py-1 font-mono text-[10.5px] font-semibold transition-colors",
                    viewMode === m.key ? "bg-brand text-white" : "text-ink-muted hover:text-ink"
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <Badge variant="outline" mono size="xs" icon={<Network className="h-3 w-3" />}>
              {nodes.length} nodes · {edges.length} links
            </Badge>
          </div>
        </div>

        {/* Category Filters */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle mr-1">
            Filter:
          </span>
          {ALL_KINDS.map((k) => {
            const count = nodes.filter((n) => n.kind === k.key).length;
            const active = visibleKinds.has(k.key);
            return (
              <button
                key={k.key}
                type="button"
                disabled={k.key === "submission"}
                onClick={() => toggleKind(k.key)}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active
                    ? "bg-ink text-white border-ink"
                    : "bg-surface text-ink-secondary border-border hover:bg-surface-subtle",
                  k.key === "submission" && "opacity-90 cursor-default"
                )}
              >
                {k.label} <span className="font-mono text-[10px] opacity-75">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Main Graph + Node Detail Panel */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-8">
            {nodes.length === 0 ? (
              <Card padding="lg" className="text-center space-y-2">
                <p className="text-sm font-semibold text-ink">No graph relationships recorded</p>
                <p className="text-xs text-ink-muted">
                  TrustLens only draws nodes and edges backed by real investigation data.
                </p>
              </Card>
            ) : viewMode === "3d" ? (
              <Suspense
                fallback={
                  <div className="flex h-[460px] items-center justify-center rounded-2xl border border-teal-500/30 tl-spatial-void text-xs font-mono text-teal-200 gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Launching 3D constellation...
                  </div>
                }
              >
                <TrustGraph3D
                  nodes={nodes}
                  edges={edges}
                  selectedId={selectedNode?.id || null}
                  onSelectNode={setSelectedNode}
                  visibleKinds={visibleKinds}
                />
              </Suspense>
            ) : (
              <TrustGraphCanvas
                nodes={nodes}
                edges={edges}
                selectedId={selectedNode?.id || null}
                onSelectNode={setSelectedNode}
                visibleKinds={visibleKinds}
                showEdgeLabels={showEdgeLabels}
                onToggleEdgeLabels={() => setShowEdgeLabels((v) => !v)}
              />
            )}
          </div>

          <Card className="xl:col-span-4">
            <CardHeader>
              <div>
                <CardTitle>Selected Node</CardTitle>
                <p className="text-xs text-ink-muted mt-0.5">
                  Click any node to highlight its direct links.
                </p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {!selectedNode ? (
                <p className="text-xs text-ink-muted">Select a node on the canvas.</p>
              ) : (
                <>
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="outline" mono size="xs">
                        {selectedNode.kind}
                      </Badge>
                      {selectedNode.risk && selectedNode.risk !== "neutral" && (
                        <Badge variant={RISK_BADGE[selectedNode.risk] || "neutral"} size="xs" dot>
                          {selectedNode.risk}
                        </Badge>
                      )}
                    </div>
                    <h4 className="text-sm font-semibold text-ink break-words">
                      {selectedNode.label}
                    </h4>
                    {selectedNode.detail && (
                      <p className="text-xs text-ink-secondary leading-relaxed break-words">
                        {selectedNode.detail}
                      </p>
                    )}
                    {selectedNode.url && (
                      <a
                        href={selectedNode.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-evidence hover:underline break-all"
                      >
                        {selectedNode.url}
                        <ExternalLink className="h-3 w-3 shrink-0" />
                      </a>
                    )}
                  </div>

                  <div className="pt-3 border-t border-border space-y-2">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                      Connected Nodes ({connectedNeighbors.length})
                    </p>
                    {connectedNeighbors.length === 0 ? (
                      <p className="text-xs text-ink-muted">No connected nodes.</p>
                    ) : (
                      <ul className="space-y-1.5 max-h-56 overflow-y-auto">
                        {connectedNeighbors.map((nb) => (
                          <li key={nb.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedNode(nb)}
                              className="w-full text-left flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-subtle/50 px-3 py-2 text-xs hover:bg-surface-subtle transition-colors"
                            >
                              <span className="truncate font-medium text-ink">{nb.label}</span>
                              <span className="font-mono text-[10px] uppercase text-ink-subtle shrink-0">
                                {nb.kind}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
