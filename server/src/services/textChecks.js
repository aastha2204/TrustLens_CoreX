const URL_REGEX = /https?:\/\/[^\s<>"')\]}]+/gi;
const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const PHONE_REGEX = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}\b/g;
const UPI_REGEX = /\b[a-zA-Z0-9._-]{2,}@(?:upi|ybl|ibl|axl|okicici|okhdfcbank|oksbi|okaxis|paytm|apl)\b/gi;
const BTC_REGEX = /\b(?:bc1[a-z0-9]{25,59}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b/g;
const ETH_REGEX = /\b0x[a-fA-F0-9]{40}\b/g;

const SIGNAL_RULES = [
  {
    key: "otp_credentials",
    title: "Requests sensitive code or credentials",
    severity: "critical",
    riskWeight: 32,
    patterns: [
      /\b(?:otp|one[- ]time password|verification code|security code|6[- ]digit code)\b/i,
      /\b(?:otp batao|otp bhejo|pin batao|code batao|password batao)\b/i,
      /\b(?:share|send|enter|confirm|verify)\b.{0,30}\b(?:password|pin|cvv|mpin|seed phrase|recovery phrase|passcode)\b/i,
    ],
    summary:
      "The message references OTPs, passwords, PINs, CVVs, or wallet recovery phrases — information legitimate institutions never ask you to share.",
  },
  {
    key: "remote_access",
    title: "Mentions remote-access software",
    severity: "critical",
    riskWeight: 30,
    patterns: [/\b(?:anydesk|teamviewer|quicksupport|rustdesk|ammyy|screen[- ]share app)\b/i],
    summary:
      "Attackers frequently direct victims to install remote-access apps under the guise of customer support or KYC verification.",
  },
  {
    key: "payment_request",
    title: "Requests money transfer or unusual payment",
    severity: "high",
    riskWeight: 22,
    patterns: [
      /\b(?:gift card|steam card|apple card|itunes card|wire transfer|western union|crypto|bitcoin|usdt|upi transfer|pay now)\b/i,
      /\b(?:processing fee|registration fee|customs fee|release fee|advance fee|security deposit|paise bhejo|paisa transfer|abhi transfer)\b/i,
    ],
    summary:
      "The content references irreversible or urgent payment methods often tied to advance-fee, parcel, or impersonation scams.",
  },
  {
    key: "urgency_pressure",
    title: "Urgency and time-pressure language",
    severity: "moderate",
    riskWeight: 14,
    patterns: [
      /\b(?:immediately|urgent|act now|within \d+\s*(?:minutes?|hours?)|expires? today|final notice|last warning|right away)\b/i,
      /\b(?:limited time|hurry|do not ignore|respond immediately)\b/i,
    ],
    summary:
      "Artificial deadlines are used to push recipients into acting before verifying the request through an official channel.",
  },
  {
    key: "threats_suspension",
    title: "Account suspension or legal threat language",
    severity: "high",
    riskWeight: 20,
    patterns: [
      /\b(?:account (?:will be |has been )?(?:suspended|blocked|closed|frozen|locked|deactivated|terminated))\b/i,
      /\b(?:account band|sim band|kyc band|digital arrest|arrest warrant|police case|legal action|penalty|fine|tax evasion|court notice)\b/i,
    ],
    summary:
      "Fear of losing account access or facing legal penalties is a common social-engineering tactic.",
  },
  {
    key: "reward_lure",
    title: "Unsolicited prize, refund, or easy-money lure",
    severity: "moderate",
    riskWeight: 16,
    patterns: [
      /\b(?:won|winner|lottery|prize|cashback|free gift|guaranteed return|double your money|part[- ]time job|earn \$\d+|earn ₹\d+)\b/i,
      /\b(?:unclaimed refund|tax refund|claim your reward)\b/i,
    ],
    summary:
      "Unsolicited financial windfalls, tax refunds, or high-pay task offers frequently precede phishing or deposit scams.",
  },
  {
    key: "impersonation_cue",
    title: "Brand or authority impersonation cue",
    severity: "moderate",
    riskWeight: 12,
    patterns: [
      /\b(?:kyc|income tax|customs department|fedex|usps|dhl|bank alert|fraud department|microsoft support|apple support|amazon security|paypal security|sbi|hdfc|icici)\b/i,
    ],
    summary:
      "References an organization frequently impersonated in phishing messages. Verify the sender outside this message.",
  },
  {
    key: "secrecy_isolation",
    title: "Asks recipient to keep quiet or switch channels",
    severity: "moderate",
    riskWeight: 12,
    patterns: [
      /\b(?:don't tell anyone|keep this confidential|do not share this message|message me on (?:whatsapp|telegram)|move to telegram)\b/i,
    ],
    summary:
      "Directing conversations onto private messaging apps or discouraging second opinions reduces detection.",
  },
];

function findMatchSnippet(text, patterns) {
  for (const regex of patterns) {
    const match = regex.exec(text);
    if (match) {
      const start = Math.max(0, match.index - 28);
      const end = Math.min(text.length, match.index + match[0].length + 28);
      const snippet = text.slice(start, end).replace(/\s+/g, " ").trim();
      return `...${snippet}...`;
    }
  }
  return null;
}

function extractCandidateClaims(text) {
  const sentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 20 && s.length <= 260);

  return sentences.slice(0, 5).map((statement, index) => ({
    id: `claim-${index + 1}`,
    statement,
    status: "unverified",
    origin: "observed",
    reasoning:
      "Extracted directly from submitted text. External fact-checking sources were not queried automatically.",
    supportingEvidence: [],
    contradictingEvidence: [],
  }));
}

export function analyzeText(rawText = "") {
  const text = String(rawText || "").trim();
  if (!text) {
    return {
      analyzed: false,
      riskDelta: 0,
      findings: [],
      entities: { urls: [], emails: [], phones: [], upiIds: [], cryptoAddresses: [] },
      claims: [],
      triggeredSignals: [],
    };
  }

  const urls = [...new Set((text.match(URL_REGEX) || []).map((u) => u.replace(/[.,;!?)]+$/, "")))];
  const emails = [...new Set(text.match(EMAIL_REGEX) || [])].slice(0, 10);
  const phones = [...new Set(text.match(PHONE_REGEX) || [])].slice(0, 10);
  const upiIds = [...new Set(text.match(UPI_REGEX) || [])].slice(0, 10);
  const cryptoAddresses = [
    ...new Set([...(text.match(BTC_REGEX) || []), ...(text.match(ETH_REGEX) || [])]),
  ].slice(0, 10);

  const findings = [];
  const triggeredSignals = [];
  let riskDelta = 0;

  for (const rule of SIGNAL_RULES) {
    const snippet = findMatchSnippet(text, rule.patterns);
    if (snippet) {
      triggeredSignals.push(rule.key);
      riskDelta += rule.riskWeight;
      findings.push({
        id: `txt-${rule.key}`,
        title: rule.title,
        category: "text",
        severity: rule.severity,
        origin: "observed",
        summary: rule.summary,
        evidence: snippet,
        sourceRef: null,
      });
    }
  }

  // Flag extracted contact/payment handles for transparency
  const extractedCount =
    emails.length + phones.length + upiIds.length + cryptoAddresses.length;
  if (extractedCount > 0) {
    const parts = [];
    if (emails.length) parts.push(`Emails: ${emails.join(", ")}`);
    if (phones.length) parts.push(`Phones: ${phones.join(", ")}`);
    if (upiIds.length) parts.push(`UPI IDs: ${upiIds.join(", ")}`);
    if (cryptoAddresses.length) parts.push(`Crypto wallets: ${cryptoAddresses.join(", ")}`);
    findings.push({
      id: "txt-entities",
      title: "Contact or payment identifiers extracted",
      category: "text",
      severity: upiIds.length || cryptoAddresses.length ? "moderate" : "info",
      origin: "observed",
      summary:
        "Review these extracted addresses/handles independently before responding or sending funds.",
      evidence: parts.join(" | "),
      sourceRef: null,
    });
  }

  return {
    analyzed: true,
    charCount: text.length,
    riskDelta: Math.min(80, riskDelta),
    findings,
    entities: { urls, emails, phones, upiIds, cryptoAddresses },
    claims: extractCandidateClaims(text),
    triggeredSignals,
  };
}
