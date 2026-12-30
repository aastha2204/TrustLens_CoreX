import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  ChevronDown,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { apiRequest } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell } from "../components/layout/index.js";
import { InvestigationTabs } from "../components/investigation/InvestigationTabs.jsx";
import { EvidenceMap } from "../components/investigation/EvidenceMap.jsx";
import { Badge, Button, Card } from "../components/ui/index.js";

export function EvidenceTrailPage() {
  const { id } = useParams();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [investigation, setInvestigation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiRequest(`/api/investigations/${id}`)
      .then((data) => {
        if (active) setInvestigation(data.investigation);
      })
      .catch((err) => {
        if (active) setError(err.message || "Could not load evidence trail.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <AppShell title="Evidence Trail" user={user} onLogout={handleLogout}>
        <div className="flex items-center justify-center py-20 gap-2 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-brand" />
          Building evidence map...
        </div>
      </AppShell>
    );
  }

  if (error || !investigation) {
    return (
      <AppShell title="Evidence Trail" user={user} onLogout={handleLogout}>
        <Card padding="lg" className="max-w-xl space-y-4">
          <div className="flex items-center gap-2 text-risk-high">
            <AlertCircle className="h-5 w-5" />
            <h2 className="text-base font-semibold">Evidence unavailable</h2>
          </div>
          <p className="text-sm text-ink-muted">{error || "Investigation not found."}</p>
          <Link to="/dashboard">
            <Button variant="secondary" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Dashboard
            </Button>
          </Link>
        </Card>
      </AppShell>
    );
  }

  const claims = investigation.claims || [];
  const sources = investigation.sources || [];
  const unknowns = investigation.unknowns || [];

  return (
    <AppShell
      title="Evidence Trail"
      subtitle={investigation.title}
      user={user}
      onLogout={handleLogout}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <InvestigationTabs id={id} />
          <div className="flex items-center gap-2 font-mono text-[11px] text-ink-muted">
            <span>{claims.length} claims</span>
            <span>·</span>
            <span>{sources.length} external source(s)</span>
          </div>
        </div>

        {/* Interactive Connected Investigation Map */}
        <EvidenceMap
          investigation={investigation}
          selectedNode={selectedNode}
          onSelectNode={setSelectedNode}
        />

        {/* Compact expandable source & limitations drawer (keeps map front-and-center) */}
        <Card variant="subtle">
          <details className="group">
            <summary className="flex items-center justify-between gap-2 px-5 py-3.5 cursor-pointer text-xs font-semibold text-ink-secondary hover:text-ink list-none">
              <span>Full source &amp; claim list ({claims.length} claims · {sources.length} sources)</span>
              <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" />
            </summary>

            <div className="px-5 pb-5 pt-3 border-t border-border space-y-4 text-xs">
              {claims.length > 0 && (
                <ul className="space-y-2">
                  {claims.map((c, idx) => (
                    <li
                      key={c.id || idx}
                      className="rounded-xl border border-border bg-surface p-3 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-ink">&ldquo;{c.statement}&rdquo;</span>
                        <Badge variant="outline" size="xs">
                          {c.status}
                        </Badge>
                      </div>
                      <p className="text-ink-muted">{c.reasoning}</p>
                    </li>
                  ))}
                </ul>
              )}

              {sources.length > 0 && (
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                    External sources retrieved
                  </p>
                  {sources.map((src, idx) => (
                    <a
                      key={idx}
                      href={src.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 font-mono text-[11px] text-evidence hover:underline break-all"
                    >
                      {src.url || src.label}
                      <ExternalLink className="h-3 w-3 shrink-0" />
                    </a>
                  ))}
                </div>
              )}

              {unknowns.length > 0 && (
                <div className="space-y-1">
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
            </div>
          </details>
        </Card>
      </div>
    </AppShell>
  );
}
