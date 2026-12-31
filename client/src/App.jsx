import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import {
  Activity,
  CheckCircle2,
  Database,
  Eye,
  KeyRound,
  Link2,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Gauge,
  Input,
  RiskConfidenceBar,
  Select,
  Textarea,
} from "./components/ui/index.js";
import { PublicNavbar, AppShell } from "./components/layout/index.js";
import { AuthProvider, useAuth } from "./context/AuthContext.jsx";
import { apiUrl } from "./api/client.js";
import {
  ProtectedRoute,
  PublicOnlyRoute,
} from "./components/auth/ProtectedRoute.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { RegisterPage } from "./pages/RegisterPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { ProfileSettingsPage } from "./pages/ProfileSettingsPage.jsx";
import { LandingPage } from "./pages/LandingPage.jsx";
import { NewInvestigationPage } from "./pages/NewInvestigationPage.jsx";
import { AnalysisProgressPage } from "./pages/AnalysisProgressPage.jsx";
import { InvestigationReportPage } from "./pages/InvestigationReportPage.jsx";
import { EvidenceTrailPage } from "./pages/EvidenceTrailPage.jsx";
import { TrustGraphPage } from "./pages/TrustGraphPage.jsx";
import { SavedReceiptsPage } from "./pages/SavedReceiptsPage.jsx";
import { ReceiptDetailPage } from "./pages/ReceiptDetailPage.jsx";
import { HistoryPage } from "./pages/HistoryPage.jsx";
import { SafetyGuidePage } from "./pages/SafetyGuidePage.jsx";

function SystemStatusStrip({ health, loading, error, onRefresh }) {
  const dbConnected = Boolean(health?.database?.connected);
  const geminiReady = Boolean(health?.integrations?.geminiConfigured);

  return (
    <Card variant="default" padding="sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant={error ? "high" : dbConnected ? "low" : "moderate"} dot mono>
            <Activity className="h-3 w-3" aria-hidden="true" />
            {loading
              ? "Checking API..."
              : error
              ? "API Unreachable"
              : "API Online"}
          </Badge>

          <Badge variant={dbConnected ? "low" : "high"} dot mono>
            <Database className="h-3 w-3" aria-hidden="true" />
            {loading
              ? "Checking MongoDB..."
              : dbConnected
              ? `MongoDB: ${health.database.database}`
              : "MongoDB Disconnected"}
          </Badge>

          <Badge variant={geminiReady ? "brand" : "neutral"} dot mono>
            <KeyRound className="h-3 w-3" aria-hidden="true" />
            {geminiReady ? "Gemini Key Set" : "Gemini Key Pending"}
          </Badge>
        </div>

        <Button
          variant="secondary"
          size="sm"
          loading={loading}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={onRefresh}
        >
          Recheck
        </Button>
      </div>

      {(error || (!loading && !dbConnected && health?.database?.error)) && (
        <p className="mt-2.5 font-mono text-[11px] text-risk-high">
          {error || health.database.error}
        </p>
      )}
    </Card>
  );
}

function DesignSystemShowcase({ health, loading, error, onRefresh, shellMode, onToggleShell }) {
  return (
    <div id="design-system" className="space-y-8">
      {/* Phase 1 Header */}
      <section className="rounded-2xl border border-border bg-surface bg-subtle-mesh p-6 sm:p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <Badge variant="brand" dot mono size="xs">
              Phase 1 · Foundation &amp; Design System
            </Badge>
            <h2 className="font-display text-4xl sm:text-5xl tracking-tight text-ink leading-[1.06]">
              Evidence before verdict,{" "}
              <span className="italic text-brand-strong">clarity by design.</span>
            </h2>
            <p className="text-sm sm:text-[15px] text-ink-secondary leading-relaxed">
              This view verifies the TrustLens design tokens, typography, reusable UI
              components, navigation shells, and live Express + MongoDB connectivity.
              No analysis data below represents a live scan.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant={shellMode === "public" ? "ink" : "secondary"}
              size="sm"
              onClick={() => onToggleShell("public")}
            >
              Public Navbar
            </Button>
            <Button
              variant={shellMode === "app" ? "ink" : "secondary"}
              size="sm"
              onClick={() => onToggleShell("app")}
            >
              App Shell
            </Button>
          </div>
        </div>
      </section>

      {/* Live Backend & MongoDB Status */}
      <SystemStatusStrip
        health={health}
        loading={loading}
        error={error}
        onRefresh={onRefresh}
      />

      {/* Typography & Color Tokens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Buttons &amp; Actions</CardTitle>
              <CardDescription>
                Restrained solid, outline, pill, and semantic variants.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <Button variant="primary">Primary</Button>
              <Button variant="ink" pill>Analyze</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="danger-soft">Report</Button>
              <Button variant="primary" loading>Scanning</Button>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border">
              <Button size="sm" variant="secondary" leftIcon={<Search className="h-3.5 w-3.5" />}>
                Small
              </Button>
              <Button size="md" variant="ink" leftIcon={<ShieldCheck className="h-4 w-4" />}>
                Medium
              </Button>
              <Button size="lg" variant="primary" leftIcon={<Lock className="h-4 w-4" />}>
                Large Action
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Status &amp; Evidence Origin Badges</CardTitle>
              <CardDescription>
                Clearly separates factual observations, external sources, and AI inference.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                Risk Levels
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="low" dot>Low Risk</Badge>
                <Badge variant="moderate" dot>Moderate Risk</Badge>
                <Badge variant="high" dot>High Risk</Badge>
                <Badge variant="critical" dot>Critical Risk</Badge>
                <Badge variant="neutral" dot>Insufficient Data</Badge>
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-border">
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                Source Attribution
              </p>
              <div className="flex flex-wrap gap-2">
                <Badge variant="observed" icon={<Eye className="h-3 w-3" />}>
                  Observed Fact
                </Badge>
                <Badge variant="external" icon={<Link2 className="h-3 w-3" />}>
                  External Evidence
                </Badge>
                <Badge variant="inference" icon={<Sparkles className="h-3 w-3" />}>
                  AI Inference
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Risk & Confidence Components (explicitly labeled as UI Preview) */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Risk Gauge &amp; Separate Confidence Scale</CardTitle>
            <CardDescription>
              UI component preview only — TrustLens keeps Risk Level and Assessment
              Confidence independent to avoid misleading certainty.
            </CardDescription>
          </div>
          <Badge variant="outline" mono size="xs">
            Component Preview
          </Badge>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
            <Gauge score={18} level="low" caption="Example" />
            <Gauge score={48} level="moderate" caption="Example" />
            <Gauge score={78} level="high" caption="Example" />
            <Gauge score={null} level="insufficient" caption="No Data" />
          </div>

          <RiskConfidenceBar
            riskLevel="high"
            riskScore={78}
            confidenceLevel="medium"
            confidenceScore={64}
            evidenceCounts={{ observed: 3, external: 1, inference: 2 }}
            note="Example layout state · Phase 1 preview"
          />
        </CardContent>
        <CardFooter>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-muted">
            <CheckCircle2 className="h-3.5 w-3.5 text-brand" />
            Risk and confidence never collapse into a binary fake/genuine claim.
          </span>
          <span className="font-mono text-[11px] text-ink-subtle">
            Gauge.jsx · RiskConfidenceBar.jsx
          </span>
        </CardFooter>
      </Card>

      {/* Form Controls */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>Form Controls</CardTitle>
            <CardDescription>
              Consistent focus states, monospace URL inputs, validation, and helper text.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Input
            label="Suspicious URL"
            placeholder="https://example.com/verify"
            mono
            leftIcon={<Link2 className="h-4 w-4" />}
            hint="Parsed locally and validated server-side before analysis."
          />
          <Select label="Submission Type" defaultValue="auto">
            <option value="auto">Auto-detect content</option>
            <option value="message">SMS / Email / Message</option>
            <option value="url">Website URL</option>
            <option value="media">Screenshot or Document</option>
          </Select>
          <Textarea
            label="Message or Claim Text"
            placeholder="Paste a message, email excerpt, or claim to verify..."
            optional
            wrapperClassName="md:col-span-2"
          />
          <Input
            label="Validation State Example"
            defaultValue="not-a-valid-url"
            mono
            error="Enter a full URL starting with http:// or https://."
            wrapperClassName="md:col-span-2"
          />
        </CardContent>
      </Card>

      {/* Next Phase Note */}
      <div
        id="how-it-works"
        className="flex items-start gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3.5 text-xs text-ink-secondary"
      >
        <p className="leading-relaxed">
          <strong className="text-ink font-semibold">Phase 1 complete.</strong>{" "}
          Authentication, investigation models, Gemini analysis, and all 13 pages are
          intentionally deferred to Phases 2–5 as requested.
        </p>
      </div>
    </div>
  );
}

function DesignSystemPage() {
  const { user } = useAuth();
  const [shellMode, setShellMode] = useState("public");
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const checkHealth = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(apiUrl("/api/health"), { credentials: "include" });
      const data = await res.json();
      setHealth(data);
    } catch {
      setHealth(null);
      setError("Could not reach Express backend at /api/health. Start the server on port 5000.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const showcase = (
    <DesignSystemShowcase
      health={health}
      loading={loading}
      error={error}
      onRefresh={checkHealth}
      shellMode={shellMode}
      onToggleShell={setShellMode}
    />
  );

  if (shellMode === "app") {
    return (
      <AppShell
        title="Design System"
        subtitle="TrustLens Phase 1 · Responsive Workspace Shell"
        user={user}
        headerActions={
          <Button variant="secondary" size="sm" onClick={() => setShellMode("public")}>
            Exit Shell Preview
          </Button>
        }
      >
        {showcase}
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas">
      <PublicNavbar user={user} />
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {showcase}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/design-system" element={<DesignSystemPage />} />

        <Route
          path="/login"
          element={
            <PublicOnlyRoute>
              <LoginPage />
            </PublicOnlyRoute>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnlyRoute>
              <RegisterPage />
            </PublicOnlyRoute>
          }
        />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <ProfileSettingsPage />
            </ProtectedRoute>
          }
        />

        {/* Phase 3 — Core Investigation Flow */}
        <Route
          path="/investigate"
          element={
            <ProtectedRoute>
              <NewInvestigationPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/investigations/:id/analyzing"
          element={
            <ProtectedRoute>
              <AnalysisProgressPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/investigations/:id"
          element={
            <ProtectedRoute>
              <InvestigationReportPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/investigations/:id/evidence"
          element={
            <ProtectedRoute>
              <EvidenceTrailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/investigations/:id/graph"
          element={
            <ProtectedRoute>
              <TrustGraphPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/history"
          element={
            <ProtectedRoute>
              <HistoryPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receipts"
          element={
            <ProtectedRoute>
              <SavedReceiptsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/receipts/:id"
          element={
            <ProtectedRoute>
              <ReceiptDetailPage />
            </ProtectedRoute>
          }
        />
        {/* Public read-only shared Trust Receipt (zero PII) */}
        <Route path="/shared/:token" element={<ReceiptDetailPage isPublic />} />
        {/* Accessible to both logged-out visitors and authenticated users */}
        <Route path="/safety-guide" element={<SafetyGuidePage />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
