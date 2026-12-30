/**
 * Short, everyday 1-line explanations for deterministic findings.
 * Keeps full original summary inside expandable "View details".
 */
const SHORT_BY_ID = {
  "txt-otp_credentials": "Asks for your OTP, password, or PIN.",
  "txt-remote_access": "Asks you to install a remote-control app.",
  "txt-payment_request": "Requests an urgent or risky payment.",
  "txt-urgency_pressure": "Pressures you to act quickly.",
  "txt-threats_suspension": "Threatens account lockout or legal action.",
  "txt-reward_lure": "Promises an unsolicited prize, refund, or easy pay.",
  "txt-impersonation_cue": "May be pretending to be a trusted brand or bank.",
  "txt-secrecy_isolation": "Asks you to keep quiet or switch apps.",
  "txt-entities": "Contains contact or payment details to double-check.",
  "media-pdf-script": "PDF contains active script or auto-open triggers.",
  "media-hash": "File type verified and fingerprinted in memory.",
};

export function getShortFindingLine(finding) {
  if (finding?.id && SHORT_BY_ID[finding.id]) {
    return SHORT_BY_ID[finding.id];
  }

  const title = String(finding?.title || "").toLowerCase();
  if (title.includes("unencrypted http")) return "Link isn't encrypted (uses HTTP, not HTTPS).";
  if (title.includes("non-standard url scheme")) return "Uses an unusual link format; blocked safely.";
  if (title.includes("embedded credentials")) return "Uses '@' trick to hide the real website.";
  if (title.includes("private or loopback")) return "Points to an internal/local IP — probe blocked.";
  if (title.includes("direct ip")) return "Points to a raw IP address instead of a domain.";
  if (title.includes("shortened url")) return "Hides the real destination behind a shortlink.";
  if (title.includes("punycode") || title.includes("homoglyph")) return "Uses lookalike characters in the domain name.";
  if (title.includes("unusual top-level domain")) return "Ends in a domain extension often used in scams.";
  if (title.includes("brand impersonation")) return "Uses a brand name on an unofficial domain.";
  if (title.includes("lookalike domain")) return "Spelling closely imitates a known brand.";
  if (title.includes("cross-domain redirect")) return "Redirects to a completely different website.";
  if (title.includes("tls certificate")) return "Site's security certificate couldn't be verified.";
  if (title.includes("ssrf guard")) return "Unsafe address — remote check blocked.";

  // Trim AI/other summaries to a crisp first sentence (~110 chars)
  const raw = String(finding?.summary || "").trim();
  const firstSentence = raw.split(/(?<=[.!?])\s+/)[0] || raw;
  return firstSentence.length > 110
    ? `${firstSentence.slice(0, 107).trim()}…`
    : firstSentence;
}

export function getShortLimitationChips(unknowns = []) {
  const joined = unknowns.join(" ").toLowerCase();
  const chips = [];
  if (joined.includes("heuristics-only") || joined.includes("ai contextual")) {
    chips.push("AI check skipped");
  }
  if (joined.includes("whois") || joined.includes("domain age") || joined.includes("blocklist")) {
    chips.push("No WHOIS / blocklists");
  }
  if (joined.includes("forensics") || joined.includes("ela") || joined.includes("deepfake")) {
    chips.push("No image forensics");
  }
  if (joined.includes("fact-check") || joined.includes("external fact")) {
    chips.push("No live fact-check");
  }
  if (joined.includes("pdf text")) {
    chips.push("PDF text limited");
  }
  if (joined.includes("not retrieved") || joined.includes("blocked")) {
    chips.push("URL unreachable / blocked");
  }
  return chips.length > 0 ? chips : ["Some checks unavailable"];
}
