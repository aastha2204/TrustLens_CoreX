import { lazy, Suspense, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  KeyRound,
  MailWarning,
  MousePointerClick,
  PhoneCall,
  ShieldAlert,
  UserX,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { AppShell, PublicNavbar } from "../components/layout/index.js";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const SafetyObject3D = lazy(() => import("../components/three/SafetyObject3D.jsx"));

const SCENARIOS = [
  {
    key: "received",
    title: "Only received suspicious content",
    subtitle: "Did not click, reply, or share info",
    severity: "low",
    icon: MailWarning,
    indiaFraudRelevant: false,
    steps: [
      { title: "Do not reply or tap any links", detail: "Even replying 'STOP' confirms your phone number or email is active." },
      { title: "Verify independently if it mentions a real brand", detail: "Visit the official website or app directly instead of using numbers or links in the message." },
      { title: "Save evidence if worth reporting", detail: "Capture a screenshot or save a TrustLens Trust Receipt, then block and report the sender as spam." },
      { title: "Warn others only after checking", detail: "Avoid forwarding viral warnings or rumors before confirming them from an authoritative source." },
    ],
    avoid: [
      "Clicking shortened URLs just 'to see where they go'.",
      "Calling phone numbers printed inside a suspicious SMS or invoice.",
    ],
  },
  {
    key: "clicked",
    title: "Clicked a suspicious link",
    subtitle: "Opened the page, did not submit details",
    severity: "moderate",
    icon: MousePointerClick,
    indiaFraudRelevant: false,
    steps: [
      { title: "Close the browser tab immediately", detail: "Do not interact with pop-ups, fake CAPTCHAs, or prompts asking to 'allow notifications'." },
      { title: "Disconnect briefly if a download started", detail: "Turn off Wi-Fi/mobile data temporarily if anything began downloading unexpectedly." },
      { title: "Check browser downloads & site permissions", detail: "Remove unrecognized downloaded files without opening them, and revoke notification permissions for unknown sites." },
      { title: "Run a built-in malware/security scan", detail: "Use Windows Defender, macOS XProtect, or Google Play Protect to confirm nothing unwanted ran." },
    ],
    avoid: [
      "Entering credentials to 'cancel' or 'verify' a pop-up alert.",
      "Installing 'browser updates' or extensions offered by the visited page.",
    ],
  },
  {
    key: "personal_info",
    title: "Entered personal information",
    subtitle: "Shared ID, address, DOB, or phone details",
    severity: "high",
    icon: UserX,
    indiaFraudRelevant: true,
    steps: [
      { title: "Document exactly what you shared", detail: "Write down the URL, timestamp, screenshots, and every field submitted (email, ID number, address, bank details)." },
      { title: "Watch for targeted follow-up scams", detail: "Exposed details are often used to make a second call or email look convincing." },
      { title: "Alert affected institutions", detail: "If you shared government ID, banking, or tax details, notify your bank or relevant agency about potential impersonation." },
      { title: "Tighten account recovery settings", detail: "Enable app-based 2FA/MFA on your primary email and financial accounts so exposed personal info alone cannot reset access." },
    ],
    avoid: [
      "Assuming 'it's only my name and number' — follow-up impersonation calls rely on those exact details.",
      "Reusing weak security questions based on exposed personal facts.",
    ],
  },
  {
    key: "otp_password",
    title: "Shared an OTP or password",
    subtitle: "Credential or one-time code exposed",
    severity: "critical",
    icon: KeyRound,
    indiaFraudRelevant: true,
    steps: [
      { title: "Change the password right now", detail: "Use the official app or website on a trusted device. Change it on any other service where you reused the same password." },
      { title: "Revoke active sessions & linked devices", detail: "Sign out of all other sessions in account security settings and remove unknown linked devices or forwarding rules." },
      { title: "Call your bank immediately if financial", detail: "Ask to freeze internet banking/UPI/cards and dispute any unauthorized login or transaction." },
      { title: "Check email filters & SMS forwarding", detail: "Attackers often set silent forwarding rules to stay inside an email account even after you reset the password." },
    ],
    avoid: [
      "Sharing a second OTP with someone promising to 'reverse' or 'cancel' the first action.",
      "Installing AnyDesk, TeamViewer, or QuickSupport to let 'support' fix the account.",
    ],
  },
  {
    key: "downloaded",
    title: "Downloaded a suspicious file",
    subtitle: "APK, PDF, ZIP, EXE, or Office attachment",
    severity: "high",
    icon: Download,
    indiaFraudRelevant: false,
    steps: [
      { title: "Do NOT open or install the file", detail: "Delete it immediately and empty your Recycle Bin / Trash." },
      { title: "If you ALREADY opened it, disconnect internet", detail: "Switch off Wi-Fi/mobile data immediately to stop data theft or remote commands." },
      { title: "Run a full offline antivirus scan", detail: "Use Windows Security (Microsoft Defender Offline Scan) or a reputable mobile/desktop scanner." },
      { title: "Reset key passwords from a DIFFERENT clean device", detail: "Change email, banking, and password-manager passwords from an uninfected phone or computer." },
    ],
    avoid: [
      "Granting 'Install unknown apps' or Accessibility permissions to APKs received via chat.",
      "Logging back into bank accounts on the same device before verifying it is clean.",
    ],
  },
  {
    key: "paid",
    title: "Made a payment",
    subtitle: "Sent UPI, card, bank transfer, or crypto",
    severity: "critical",
    icon: CreditCard,
    indiaFraudRelevant: true,
    steps: [
      { title: "Contact your bank / payment app immediately", detail: "Report the unauthorized/fraudulent transaction right away — speed significantly improves recovery chances (freeze card, UPI handle, or account)." },
      { title: "Report cyber financial fraud immediately", detail: "File a complaint through your national cybercrime portal and helpline before evidence expires (India: call 1930 and submit at cybercrime.gov.in)." },
      { title: "Preserve every piece of evidence", detail: "Save UTR / transaction reference IDs, bank SMS alerts, recipient UPI/account number, phone numbers, chat logs, and screenshots." },
      { title: "Ignore 'recovery agents' contacting you", detail: "Secondary scammers target recent fraud victims offering paid 'refund recovery'. Only deal directly with your bank and official authorities." },
    ],
    avoid: [
      "Paying another 'tax', 'unlock', or 'refund fee' to release money already sent.",
      "Deleting WhatsApp chats, call logs, or SMS alerts before reporting.",
    ],
  },
];

const SCENE_LABEL = {
  received: "Phishing",
  clicked: "Malicious Links",
  personal_info: "Identity Theft",
  otp_password: "OTP Fraud",
  downloaded: "Fake Rewards",
  paid: "Financial Scams",
};

const SEVERITY_BADGE = {
  low: { variant: "low", label: "Low Urgency" },
  moderate: { variant: "moderate", label: "Moderate Urgency" },
  high: { variant: "high", label: "High Urgency" },
  critical: { variant: "critical", label: "Immediate Action" },
};

export function SafetyGuidePage() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [selectedKey, setSelectedKey] = useState("paid");
  const [hoveredKey, setHoveredKey] = useState(null);
  const [checked, setChecked] = useState({});

  const scenario = SCENARIOS.find((s) => s.key === selectedKey) || SCENARIOS[0];
  const badge = SEVERITY_BADGE[scenario.severity];

  const toggleStep = (idx) => {
    const id = `${scenario.key}-${idx}`;
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const completedCount = scenario.steps.filter(
    (_, idx) => checked[`${scenario.key}-${idx}`]
  ).length;

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  const content = (
    <div className="space-y-6 max-w-5xl">
      <section className="space-y-2 max-w-2xl">
        <Badge variant="brand" size="xs" dot mono>
          Situation-Specific Recovery
        </Badge>
        <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink">
          What happened? Pick your exact{" "}
          <span className="italic text-brand-strong">situation.</span>
        </h2>
        <p className="text-sm text-ink-secondary leading-relaxed">
          Recovery steps differ sharply depending on whether you only saw a message,
          clicked a link, shared credentials, or sent money.
        </p>
      </section>

      {/* 3D Interactive Scenario Picker */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SCENARIOS.map((item) => {
          const Icon = item.icon;
          const active = item.key === selectedKey;
          const hovered = item.key === hoveredKey;
          const iconFallback = (
            <div className="flex h-full w-full items-center justify-center">
              <span
                className={cn(
                  "inline-flex h-12 w-12 items-center justify-center rounded-2xl border",
                  active
                    ? "bg-brand text-white border-brand"
                    : "bg-surface text-ink border-border"
                )}
              >
                <Icon className="h-6 w-6" />
              </span>
            </div>
          );

          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSelectedKey(item.key)}
              onMouseEnter={() => setHoveredKey(item.key)}
              onMouseLeave={() => setHoveredKey(null)}
              className={cn(
                "text-left rounded-2xl border overflow-hidden transition-all duration-200 flex flex-col",
                active
                  ? "border-brand bg-brand-soft/35 shadow-[var(--shadow-panel)] -translate-y-0.5"
                  : "border-border bg-surface hover:border-brand-border hover:shadow-[var(--shadow-panel)] hover:-translate-y-0.5"
              )}
            >
              <div className="relative h-36 w-full bg-subtle-mesh border-b border-border/70">
                <div className="absolute top-2.5 left-2.5 z-10 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted bg-surface/85 border border-border rounded-full px-2 py-0.5 backdrop-blur-sm">
                  {SCENE_LABEL[item.key]}
                </div>
                <div className="absolute top-2.5 right-2.5 z-10">
                  <Badge variant={SEVERITY_BADGE[item.severity].variant} size="xs">
                    {item.severity}
                  </Badge>
                </div>
                <Suspense fallback={iconFallback}>
                  <SafetyObject3D
                    scenarioKey={item.key}
                    hovered={hovered}
                    active={active}
                    fallback={iconFallback}
                  />
                </Suspense>
              </div>
              <div className="p-3.5 space-y-0.5">
                <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
                <p className="text-xs text-ink-muted">{item.subtitle}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Indian Financial Cyber Fraud Helpline Card (shown when relevant!) */}
      {scenario.indiaFraudRelevant && (
        <div className="rounded-2xl border border-risk-high-border bg-risk-high-bg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-2xl">
            <div className="flex items-center gap-2 text-risk-high font-semibold text-sm">
              <PhoneCall className="h-4 w-4 shrink-0" />
              India Financial Cyber Fraud — Act Immediately
            </div>
            <p className="text-xs text-risk-critical/90 leading-relaxed">
              Call the official National Cyber Crime Helpline at{" "}
              <strong className="font-mono text-sm">1930</strong> immediately to freeze
              suspicious fund movement, and file your formal complaint at{" "}
              <strong className="font-mono">cybercrime.gov.in</strong> with your UTR/transaction
              reference, screenshots, and sender details.
            </p>
          </div>
          <a
            href="https://cybercrime.gov.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0"
          >
            <Button
              variant="danger"
              size="sm"
              rightIcon={<ExternalLink className="h-3.5 w-3.5" />}
            >
              cybercrime.gov.in
            </Button>
          </a>
        </div>
      )}

      {/* Active Checklist + Avoid Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-8">
          <CardHeader>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Badge variant={badge.variant} size="xs" dot>
                  {badge.label}
                </Badge>
                <span className="font-mono text-[11px] text-ink-subtle">
                  {completedCount} / {scenario.steps.length} done
                </span>
              </div>
              <CardTitle>{scenario.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {scenario.steps.map((step, idx) => {
              const isDone = Boolean(checked[`${scenario.key}-${idx}`]);
              return (
                <label
                  key={idx}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors",
                    isDone
                      ? "border-risk-low-border bg-risk-low-bg/50"
                      : "border-border bg-surface-subtle/40 hover:bg-surface-subtle"
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isDone}
                    onChange={() => toggleStep(idx)}
                    className="mt-1 h-4 w-4 rounded accent-brand shrink-0 cursor-pointer"
                  />
                  <div className="space-y-0.5">
                    <p
                      className={cn(
                        "text-sm font-semibold",
                        isDone ? "text-ink-muted line-through" : "text-ink"
                      )}
                    >
                      <span className="font-mono text-[11px] text-ink-subtle mr-2">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {step.title}
                    </p>
                    <p className="text-xs text-ink-secondary leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </label>
              );
            })}
            <p className="text-[11px] text-ink-subtle pt-2">
              Checklist progress stays in this browser tab only and is not transmitted.
            </p>
          </CardContent>
        </Card>

        <div className="lg:col-span-4 space-y-4">
          <Card variant="subtle" padding="md" className="space-y-3">
            <div className="flex items-center gap-2 text-risk-high text-xs font-semibold uppercase tracking-wider font-mono">
              <AlertTriangle className="h-3.5 w-3.5" />
              What NOT to do
            </div>
            <ul className="space-y-2.5">
              {scenario.avoid.map((line, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-xs text-ink-secondary leading-relaxed"
                >
                  <ShieldAlert className="h-3.5 w-3.5 text-risk-high shrink-0 mt-0.5" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </Card>

          <Card padding="md" className="space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <CheckCircle2 className="h-4 w-4 text-brand" />
              Have suspicious content to inspect?
            </div>
            <p className="text-xs text-ink-muted leading-relaxed">
              Run a TrustLens check to collect observed indicators and save a Trust Receipt
              before filing a dispute.
            </p>
            <Link to={isAuthenticated ? "/investigate" : "/register"}>
              <Button variant="ink" size="sm" className="w-full mt-1">
                {isAuthenticated ? "Start Investigation" : "Create Account to Investigate"}
              </Button>
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-canvas">
        <PublicNavbar user={user} />
        <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
          {content}
        </main>
      </div>
    );
  }

  return (
    <AppShell
      title="Recovery & Safety Guide"
      subtitle="Step-by-step response matched to what happened"
      user={user}
      onLogout={handleLogout}
    >
      {content}
    </AppShell>
  );
}
