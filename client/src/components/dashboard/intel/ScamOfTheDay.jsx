import { useEffect, useState } from "react";
import { Tilt3D } from "../../three/Tilt3D.jsx";
import {
  Briefcase,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Landmark,
  Package,
  PhoneCall,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";

const SCAM_PATTERNS = [
  {
    id: "digital-arrest",
    category: "Impersonation",
    title: "Digital Arrest Video Call",
    icon: PhoneCall,
    exampleParts: [
      { text: "“This is Mumbai Police Cyber Cell. A parcel in your name has illegal items. " },
      { text: "Stay on Skype video call", hit: true },
      { text: " or we will issue an arrest warrant. " },
      { text: "Transfer funds to a safe verification account", hit: true },
      { text: " now.”" },
    ],
    signs: [
      "Police never conduct 'digital arrests' over video calls.",
      "Demands secrecy and keeps you isolated on call.",
      "Asks for money to 'clear' your name.",
    ],
    safeTip: "Hang up immediately and call 1930 or visit cybercrime.gov.in.",
    detail:
      "Attackers spoof caller IDs and wear fake uniforms to panic victims into transferring savings into mule accounts under the false claim of RBI or court verification.",
  },
  {
    id: "upi-collect",
    category: "UPI Fraud",
    title: "Fake Refund / Collect Request",
    icon: CreditCard,
    exampleParts: [
      { text: "“Your refund of ₹4,500 is ready. " },
      { text: "Approve the UPI request and enter your PIN", hit: true },
      { text: " to receive money instantly.”" },
    ],
    signs: [
      "Entering a UPI PIN sends money — never receives it.",
      "Unexpected QR code sent for a 'refund'.",
    ],
    safeTip: "Decline collect requests you didn't initiate; never enter PIN to receive funds.",
    detail:
      "Fraudsters pose as marketplace buyers or support agents and send UPI collect requests disguised as refunds or cashback.",
  },
  {
    id: "courier-scam",
    category: "Fake Courier",
    title: "Customs / Parcel Held Call",
    icon: Package,
    exampleParts: [
      { text: "“Your FedEx parcel is stuck at customs. " },
      { text: "Press 1 immediately", hit: true },
      { text: " to speak to an officer or " },
      { text: "your Aadhaar will be blocked", hit: true },
      { text: ".”" },
    ],
    signs: [
      "Automated threat referencing Aadhaar or drugs.",
      "Transferred straight to a fake 'police officer'.",
    ],
    safeTip: "Track parcels strictly on the courier's official website using your own order ID.",
    detail:
      "IVR calls scare targets into believing contraband was shipped using their ID, pushing them into follow-up extortion calls.",
  },
  {
    id: "bank-kyc",
    category: "Banking Phishing",
    title: "KYC Expiry SMS Link",
    icon: Landmark,
    exampleParts: [
      { text: "“Dear customer, " },
      { text: "your bank account will be blocked today", hit: true },
      { text: ". Update KYC at " },
      { text: "http://kyc-bank-verify.xyz", hit: true },
      { text: " immediately.”" },
    ],
    signs: [
      "Urgent deadline ('today' / '2 hours').",
      "Unofficial domain ending in .xyz or hyphenated prefix.",
    ],
    safeTip: "Open your bank's official app directly — never tap SMS KYC links.",
    detail:
      "Shortened or lookalike SMS links load cloned banking login pages that steal passwords, debit card details, and OTPs.",
  },
  {
    id: "fake-job",
    category: "Job Scam",
    title: "Part-Time Task Fee Offer",
    icon: Briefcase,
    exampleParts: [
      { text: "“" },
      { text: "Earn ₹5,000/day liking YouTube videos", hit: true },
      { text: ". Join Telegram and pay a " },
      { text: "₹1,000 refundable registration fee", hit: true },
      { text: ".”" },
    ],
    signs: [
      "Unrealistic pay for trivial tasks.",
      "Moves quickly to Telegram/WhatsApp and asks for deposits.",
    ],
    safeTip: "Never pay an upfront fee to unlock a salary or 'prepaid task'.",
    detail:
      "Victims are briefly shown small payouts to build trust before being pushed into large 'VIP task' deposits that cannot be withdrawn.",
  },
];

function getTodayIndex() {
  const start = new Date(new Date().getFullYear(), 0, 0);
  const day = Math.floor((Date.now() - start.getTime()) / (1000 * 60 * 60 * 24));
  return day % SCAM_PATTERNS.length;
}

export function ScamOfTheDay() {
  const [index, setIndex] = useState(() => getTodayIndex());
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const scam = SCAM_PATTERNS[index];
  const Icon = scam.icon;

  return (
    <>
    <Tilt3D maxTilt={4} glareColor="rgba(20, 184, 166, 0.14)" className="h-full rounded-2xl">
    <div className="relative flex flex-col justify-between rounded-2xl border border-brand-border bg-gradient-to-br from-[#ECFEFA] via-[#F5FCFA] to-surface p-6 shadow-[var(--shadow-panel)] h-full space-y-5 overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700 shrink-0 shadow-xs">
            <Icon className="h-5 w-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-brand-strong font-semibold">
                Scam of the Day
              </span>
              <span className="inline-flex items-center rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 font-mono text-[9.5px] font-semibold text-amber-800 uppercase tracking-wide">
                {scam.category}
              </span>
            </div>
            <h3 className="text-xl font-semibold text-ink leading-snug tracking-tight">
              {scam.title}
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            aria-label="Previous scam briefing"
            onClick={() => setIndex((i) => (i - 1 + SCAM_PATTERNS.length) % SCAM_PATTERNS.length)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-brand-border/80 bg-surface text-ink-secondary hover:bg-brand-soft hover:text-brand-strong transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next scam briefing"
            onClick={() => setIndex((i) => (i + 1) % SCAM_PATTERNS.length)}
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-brand-border/80 bg-surface text-ink-secondary hover:bg-brand-soft hover:text-brand-strong transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Realistic Example with Restrained Amber Highlights */}
      <p className="rounded-xl border border-brand-border/60 bg-surface/95 p-3.5 text-xs text-ink-secondary leading-relaxed shadow-xs">
        {scam.exampleParts.map((part, i) =>
          part.hit ? (
            <mark
              key={i}
              className="rounded bg-amber-100/90 text-amber-950 px-1 py-0.5 font-medium border-b border-amber-400"
            >
              {part.text}
            </mark>
          ) : (
            <span key={i}>{part.text}</span>
          )
        )}
      </p>

      {/* Top 2–3 Warning Signs */}
      <ul className="space-y-1.5 text-xs text-ink-secondary">
        {scam.signs.slice(0, 3).map((sign) => (
          <li key={sign} className="flex items-start gap-2">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>{sign}</span>
          </li>
        ))}
      </ul>

      {/* Stay Safe + Prominent Explore CTA */}
      <div className="space-y-3 border-t border-brand-border/60 pt-3">
        <div className="flex items-start gap-2 text-xs text-brand-strong font-medium">
          <ShieldCheck className="h-4 w-4 text-brand shrink-0 mt-0.5" />
          <span>{scam.safeTip}</span>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full rounded-xl bg-brand hover:bg-brand-hover px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors cursor-pointer"
        >
          Explore Scam
        </button>
      </div>
    </div>
    </Tilt3D>

      {/* Detail Modal (outside Tilt3D so position: fixed covers the viewport) */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={scam.title}
            className="w-full max-w-md rounded-2xl border border-border bg-surface text-ink p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-brand-strong font-semibold">
                  Awareness Briefing · {scam.category}
                </p>
                <h4 className="text-lg font-semibold text-ink mt-0.5">{scam.title}</h4>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setOpen(false)}
                className="text-ink-muted hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs sm:text-sm text-ink-secondary leading-relaxed">{scam.detail}</p>
            <div className="rounded-xl border border-brand-border bg-brand-soft p-3 text-xs text-brand-strong">
              <strong className="block mb-1">How to stay safe</strong>
              {scam.safeTip}
            </div>
            <p className="font-mono text-[10px] text-ink-subtle">
              Curated pattern database · India helpline: 1930 · cybercrime.gov.in
            </p>
          </div>
        </div>
      )}
    </>
  );
}
