import { useState } from "react";
import { ArrowRight, CheckCircle2, HelpCircle, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import { Badge } from "../ui/Badge.jsx";
import { Button } from "../ui/Button.jsx";
import { Card } from "../ui/Card.jsx";
import { cn } from "../../lib/cn.js";

const STORAGE_KEY = "trustlens_scam_detective_done";

export const PRACTICE_CASES = [
  {
    id: "case-otp",
    channel: "SMS",
    snippet: "Your bank card is blocked today. Reply with the 6-digit OTP to keep it active.",
    isSuspicious: true,
    why: "Urgency + OTP request. Real banks never ask you to share a 6-digit code.",
  },
  {
    id: "case-receipt",
    channel: "App Notice",
    snippet: "Your monthly statement is ready. Open the official app to view it. We never ask for passwords.",
    isSuspicious: false,
    why: "No links, no panic, no secret info requested. Points you to the official app.",
  },
  {
    id: "case-url",
    channel: "Email Link",
    snippet: "https://paypa1-secure-check.xyz/login — Confirm your account now.",
    isSuspicious: true,
    why: "Lookalike spelling ('1' instead of 'l') on an unusual .xyz domain.",
  },
  {
    id: "case-job",
    channel: "Chat Forward",
    snippet: "Earn ₹4,000/day liking videos. Pay a ₹500 joining fee via UPI to start.",
    isSuspicious: true,
    why: "Easy-money promise paired with an upfront fee is a classic task scam.",
  },
];

export function readCompletedPracticeIds() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((id) => PRACTICE_CASES.some((c) => c.id === id)) : [];
  } catch {
    return [];
  }
}

export function ScamDetectiveCard({ onProgressChange = null }) {
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState(null); // true = suspicious, false = safe
  const [doneIds, setDoneIds] = useState(() => readCompletedPracticeIds());

  const item = PRACTICE_CASES[index];
  const answered = choice !== null;
  const isCorrect = answered && choice === item.isSuspicious;

  const pick = (guessSuspicious) => {
    setChoice(guessSuspicious);
    if (!doneIds.includes(item.id)) {
      const next = [...doneIds, item.id];
      setDoneIds(next);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors in private browsing
      }
      if (onProgressChange) onProgressChange(next.length);
    }
  };

  const nextCase = () => {
    setChoice(null);
    setIndex((prev) => (prev + 1) % PRACTICE_CASES.length);
  };

  const resetProgress = () => {
    setChoice(null);
    setIndex(0);
    setDoneIds([]);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (onProgressChange) onProgressChange(0);
  };

  return (
    <Card variant="subtle" padding="md" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink">
          <HelpCircle className="h-3.5 w-3.5 text-brand" />
          Scam Detective
        </span>
        <Badge variant="outline" size="xs" mono title="Separate from your real investigations">
          Practice {doneIds.length}/{PRACTICE_CASES.length}
        </Badge>
      </div>

      <div className="rounded-xl border border-border bg-surface p-3 space-y-1">
        <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
          {item.channel}
        </span>
        <p className="text-xs font-medium text-ink leading-relaxed">{item.snippet}</p>
      </div>

      {!answered ? (
        <div className="grid grid-cols-2 gap-2">
          <Button
            variant="danger-soft"
            size="sm"
            leftIcon={<ShieldAlert className="h-3.5 w-3.5" />}
            onClick={() => pick(true)}
          >
            Suspicious
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<CheckCircle2 className="h-3.5 w-3.5 text-risk-low" />}
            onClick={() => pick(false)}
          >
            Looks safe
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            "rounded-xl border p-3 space-y-2 text-xs",
            isCorrect
              ? "border-risk-low-border bg-risk-low-bg/70 text-risk-low"
              : "border-risk-moderate-border bg-risk-moderate-bg/70 text-risk-moderate"
          )}
        >
          <div className="flex items-center gap-1.5 font-semibold">
            {isCorrect ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <XCircle className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>
              {isCorrect ? "Good catch!" : item.isSuspicious ? "Watch out — suspicious." : "Actually safe."}
            </span>
          </div>
          <p className="text-ink-secondary leading-snug">{item.why}</p>
          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={nextCase}
              className="inline-flex items-center gap-1 font-semibold text-ink hover:text-brand"
            >
              Next example
              <ArrowRight className="h-3 w-3" />
            </button>
            {doneIds.length === PRACTICE_CASES.length && (
              <button
                type="button"
                onClick={resetProgress}
                className="inline-flex items-center gap-1 text-[11px] text-ink-muted hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" />
                Reset
              </button>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}
