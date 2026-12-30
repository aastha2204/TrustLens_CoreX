import { useState } from "react";
import {
  Award,
  CheckCircle2,
  Pin,
  RotateCcw,
  Search,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { Button } from "../ui/Button.jsx";
import { Badge } from "../ui/Badge.jsx";
import { cn } from "../../lib/cn.js";

const GAME_CASES = [
  {
    id: "game-whatsapp-prize",
    channel: "WhatsApp",
    sender: "Unknown (+91 98XXX XXXXX)",
    tokens: [
      { id: "w1", text: "Hi friend, good news!" },
      { id: "w2", text: "You won ₹25,000 in a lucky draw.", isClue: true, why: "Unsolicited prize offers are classic scam bait." },
      { id: "w3", text: "Send a ₹499 processing fee via UPI", isClue: true, why: "Real prizes never ask you to pay first." },
      { id: "w4", text: "within 10 minutes", isClue: true, why: "Tight deadlines rush you into skipping checks." },
      { id: "w5", text: "or it goes to the next winner." },
    ],
  },
  {
    id: "game-sms-electricity",
    channel: "SMS",
    sender: "VM-PWRBL",
    tokens: [
      { id: "e1", text: "Electricity bill update:" },
      { id: "e2", text: "Your power will be cut tonight at 9:30 PM.", isClue: true, why: "Sudden disconnection threats create panic." },
      { id: "e3", text: "Call officer immediately at 91XXXX2210", isClue: true, why: "Utility providers never use random mobile numbers." },
      { id: "e4", text: "and install QuickSupport app.", isClue: true, why: "Remote-access apps let scammers drain accounts." },
    ],
  },
  {
    id: "game-sms-parcel",
    channel: "SMS",
    sender: "AX-DLVRY",
    tokens: [
      { id: "p1", text: "Your package could not be delivered." },
      { id: "p2", text: "Incomplete address noted." },
      { id: "p3", text: "Confirm details at http://in-post-fix.top", isClue: true, why: "Lookalike .top link instead of the official courier site." },
      { id: "p4", text: "and pay ₹12 redelivery fee with card.", isClue: true, why: "Small card fee pages steal full card details and OTPs." },
    ],
  },
];

function getAchievement(found, total, wrong) {
  if (found === total && wrong === 0) {
    return { title: "Master Sleuth", tone: "bg-brand-soft border-brand-border text-brand-strong" };
  }
  if (found >= Math.ceil(total / 2)) {
    return { title: "Sharp-Eyed Investigator", tone: "bg-evidence-bg border-evidence-border text-evidence" };
  }
  return { title: "Rookie Detective", tone: "bg-risk-moderate-bg border-risk-moderate-border text-risk-moderate" };
}

export function SpotTheScamGame() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState([]);
  const [submitted, setSubmitted] = useState(false);

  const current = GAME_CASES[round];
  const clues = current.tokens.filter((t) => t.isClue);
  const foundCount = clues.filter((t) => picked.includes(t.id)).length;
  const wrongCount = picked.filter(
    (id) => !current.tokens.find((t) => t.id === id)?.isClue
  ).length;
  const achievement = getAchievement(foundCount, clues.length, wrongCount);

  const toggleToken = (id) => {
    if (submitted) return;
    setPicked((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const playAgain = (advance = false) => {
    setPicked([]);
    setSubmitted(false);
    if (advance) setRound((r) => (r + 1) % GAME_CASES.length);
  };

  return (
    <section
      aria-label="Can You Spot the Scam mini-game"
      className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[var(--shadow-card)] space-y-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft border border-brand-border text-brand-strong">
            <Search className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-sm sm:text-base font-bold tracking-tight text-ink">
              CAN YOU SPOT THE SCAM?
            </h3>
            <p className="text-xs text-ink-muted">
              Put your scam-detection skills to the test!
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="outline" mono size="xs">
            Case {round + 1} / {GAME_CASES.length}
          </Badge>
          <Badge variant="moderate" size="xs" mono>
            {submitted ? `Score ${foundCount}/${clues.length}` : `${picked.length} clue(s) pinned`}
          </Badge>
        </div>
      </div>

      {/* Playful Message Frame (light theme, amber clue markers) */}
      <div className="rounded-2xl border border-border-strong/70 bg-canvas p-4 sm:p-5 space-y-3">
        <div className="flex items-center justify-between text-[11px] font-mono text-ink-muted border-b border-border pb-2">
          <span>{current.channel} · From: {current.sender}</span>
          <span className="text-brand-strong font-medium">
            {submitted ? "Case Reviewed" : "Tap suspicious phrases"}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 items-center leading-relaxed">
          {current.tokens.map((tok) => {
            const isPicked = picked.includes(tok.id);
            const isRight = submitted && tok.isClue && isPicked;
            const isMissed = submitted && tok.isClue && !isPicked;
            const isWrong = submitted && !tok.isClue && isPicked;

            return (
              <button
                key={tok.id}
                type="button"
                disabled={submitted}
                onClick={() => toggleToken(tok.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm text-left transition-all duration-150 cursor-pointer disabled:cursor-default",
                  !submitted && !isPicked && "bg-surface border-border text-ink hover:border-risk-moderate hover:bg-risk-moderate-bg/50",
                  !submitted && isPicked && "bg-risk-moderate-bg border-risk-moderate text-ink font-medium shadow-xs -translate-y-0.5",
                  isRight && "bg-risk-low-bg border-risk-low text-risk-low font-semibold",
                  isMissed && "bg-risk-moderate-bg border-risk-moderate text-risk-moderate font-medium",
                  isWrong && "bg-surface-muted border-border-strong text-ink-subtle line-through"
                )}
              >
                {!submitted && isPicked && <Pin className="h-3.5 w-3.5 text-risk-moderate shrink-0" />}
                {isRight && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                {isMissed && <ShieldAlert className="h-3.5 w-3.5 shrink-0" />}
                {isWrong && <XCircle className="h-3.5 w-3.5 shrink-0" />}
                <span>{tok.text}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls OR Detective Stamp Reveal */}
      {!submitted ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-ink-muted">
            Click words or phrases that look fishy, then submit.
          </p>
          <Button
            variant="ink"
            size="md"
            pill
            disabled={picked.length === 0}
            onClick={() => setSubmitted(true)}
            leftIcon={<Search className="h-4 w-4" />}
          >
            Submit Answer
          </Button>
        </div>
      ) : (
        <div className="space-y-4 animate-tl-reveal">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider -rotate-1",
                  achievement.tone
                )}
              >
                <Award className="h-4 w-4" />
                {achievement.title}
              </span>
              <span className="font-mono text-xs text-ink-secondary">
                Found <strong>{foundCount}</strong> of <strong>{clues.length}</strong> clues
                {wrongCount > 0 ? ` · ${wrongCount} harmless picked` : ""}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => playAgain(false)}
              >
                Play Again
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => playAgain(true)}
              >
                Next Case
              </Button>
            </div>
          </div>

          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {clues.map((c) => {
              const hit = picked.includes(c.id);
              return (
                <li
                  key={c.id}
                  className={cn(
                    "rounded-xl border p-3 text-xs space-y-1",
                    hit
                      ? "border-risk-low-border bg-risk-low-bg/60"
                      : "border-risk-moderate-border bg-risk-moderate-bg/60"
                  )}
                >
                  <p className="font-semibold text-ink flex items-center gap-1.5">
                    {hit ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-risk-low shrink-0" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 text-risk-moderate shrink-0" />
                    )}
                    <span className="truncate">{c.text}</span>
                  </p>
                  <p className="text-ink-secondary leading-snug">{c.why}</p>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
