import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Clock,
  FileCheck2,
  FileSearch,
  FileText,
  Image as ImageIcon,
  KeyRound,
  Link2,
  MessageSquareText,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { BrandMark, PublicNavbar } from "../components/layout/index.js";
import { Badge, Button, Card, CardContent, Gauge } from "../components/ui/index.js";
import { cn } from "../lib/cn.js";

const DEMOS = {
  sms: {
    label: "SMS",
    snippet: "“Your bank account is blocked today. Enter your OTP at verify-bank.example.”",
    score: 86,
    level: "critical",
    verdict: "Likely phishing — don't reply.",
    signs: [
      { icon: KeyRound, text: "Requests OTP" },
      { icon: Clock, text: "Creates urgency" },
      { icon: Link2, text: "Suspicious link" },
    ],
  },
  url: {
    label: "URL",
    snippet: "https://paypa1-account-check.xyz/login",
    score: 72,
    level: "high",
    verdict: "Lookalike domain — don't sign in.",
    signs: [
      { icon: ShieldAlert, text: "Imitates PayPal" },
      { icon: Link2, text: "Unusual .xyz domain" },
    ],
  },
};

const STEPS = [
  { num: "01", title: "Submit", text: "Paste or upload suspicious content.", icon: UploadCloud },
  { num: "02", title: "Analyse", text: "Detect warning signs and review evidence.", icon: SearchCheck },
  { num: "03", title: "Understand", text: "See the result and know what to do next.", icon: ShieldCheck },
];

const CHECK_TYPES = [
  { label: "Messages", icon: MessageSquareText },
  { label: "URLs", icon: Link2 },
  { label: "Images", icon: ImageIcon },
  { label: "Documents & claims", icon: FileText },
];

const WHY_ITEMS = [
  { label: "Detect warning signs", icon: ShieldAlert },
  { label: "Explore evidence", icon: FileSearch },
  { label: "Understand risks", icon: SearchCheck },
  { label: "Take safer actions", icon: FileCheck2 },
];

export function LandingPage() {
  const { user, isAuthenticated, demoMode } = useAuth();
  const [demoKey, setDemoKey] = useState("sms");
  const demo = DEMOS[demoKey];

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      <PublicNavbar user={user} />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-subtle-mesh border-b border-border/80">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <h1 className="font-display text-5xl sm:text-6xl tracking-tight text-ink leading-[1.03]">
                  Not sure if it&apos;s real?{" "}
                  <span className="italic text-brand-strong">
                    Find out before you trust it.
                  </span>
                </h1>

                <p className="text-base text-ink-secondary max-w-md">
                  Check suspicious messages, links, images and claims in one place.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Link to={demoMode ? "/dashboard" : isAuthenticated ? "/investigate" : "/register"}>
                    <Button
                      variant="ink"
                      size="lg"
                      pill
                      rightIcon={<ArrowRight className="h-4 w-4" />}
                    >
                      {demoMode ? "Explore Live Demo" : "Start Investigation"}
                    </Button>
                  </Link>
                  {demoMode && (
                    <Badge variant="moderate" dot mono size="xs">
                      Demo Mode — Data may not persist
                    </Badge>
                  )}
                </div>
              </div>

              {/* Visual Demo Preview */}
              <div className="lg:col-span-6">
                <Card variant="elevated" className="overflow-hidden">
                  <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-subtle/70 px-5 py-2.5">
                    <Badge variant="outline" mono size="xs">
                      Sample Demo
                    </Badge>
                    <div className="flex gap-1">
                      {Object.entries(DEMOS).map(([key, item]) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setDemoKey(key)}
                          className={cn(
                            "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                            demoKey === key
                              ? "bg-ink text-white"
                              : "text-ink-muted hover:bg-surface hover:text-ink"
                          )}
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <CardContent className="pt-5 space-y-4">
                    <div className="rounded-xl border border-border bg-surface-subtle/50 px-3.5 py-2.5 font-mono text-xs text-ink-secondary break-words">
                      {demo.snippet}
                    </div>

                    <div className="flex flex-col sm:flex-row items-center gap-5">
                      <Gauge
                        score={demo.score}
                        level={demo.level}
                        caption="Risk"
                        size={116}
                      />
                      <div className="flex-1 space-y-2.5 text-center sm:text-left">
                        <p className="text-sm font-semibold text-ink">{demo.verdict}</p>
                        <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                          {demo.signs.map((s) => {
                            const Icon = s.icon;
                            return (
                              <span
                                key={s.text}
                                className="inline-flex items-center gap-1.5 rounded-full border border-risk-high-border bg-risk-high-bg px-2.5 py-1 text-[11px] font-medium text-risk-high"
                              >
                                <Icon className="h-3 w-3" />
                                {s.text}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* How it works — 3 visual connected steps */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink mb-7">
            How it works
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className="flex items-center gap-3">
                  <Card padding="md" className="flex-1 space-y-3 h-full">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft border border-brand-border text-brand-strong">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="font-mono text-xs text-ink-subtle font-semibold">
                        {step.num}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                    <p className="text-xs text-ink-muted">{step.text}</p>
                  </Card>
                  {idx < STEPS.length - 1 && (
                    <ArrowRight className="hidden md:block h-4 w-4 text-ink-subtle shrink-0" />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* What can you check? */}
        <section id="features" className="border-y border-border/80 bg-surface/60">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-7">
            <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink">
              What can you check?
            </h2>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {CHECK_TYPES.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.label}
                    to={isAuthenticated ? "/investigate" : "/register"}
                    className="group rounded-2xl border border-border bg-surface p-5 flex flex-col items-center text-center gap-3 hover:border-brand-border hover:bg-brand-soft/30 transition-colors"
                  >
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-surface-subtle border border-border text-ink group-hover:text-brand group-hover:border-brand-border transition-colors">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="text-sm font-semibold text-ink">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Why TrustLens? */}
        <section id="privacy" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8 space-y-7">
          <h2 className="font-display text-3xl sm:text-4xl tracking-tight text-ink">
            Why TrustLens?
          </h2>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {WHY_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="rounded-2xl border border-border bg-surface-subtle/60 px-4 py-4 flex items-center gap-3"
                >
                  <Icon className="h-4 w-4 text-brand shrink-0" />
                  <span className="text-xs sm:text-sm font-semibold text-ink">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandMark />
          <nav className="flex flex-wrap items-center gap-6 text-xs font-medium text-ink-secondary">
            <Link to="/login" className="hover:text-ink">Sign in</Link>
            <Link to="/register" className="hover:text-ink">Register</Link>
            <Link to="/safety-guide" className="hover:text-ink">Safety Guide</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
