import net from "node:net";
import { safeFetchMetadata, isBlockedHostname, isBlockedIp } from "./ssrfGuard.js";

const URL_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "rb.gy",
  "cutt.ly",
  "shorturl.at",
  "tiny.cc",
  "rebrand.ly",
  "lnkd.in",
]);

const SUSPICIOUS_TLDS = new Set([
  "zip",
  "mov",
  "top",
  "xyz",
  "click",
  "tk",
  "ml",
  "ga",
  "cf",
  "gq",
  "rest",
  "work",
  "support",
  "vip",
  "buzz",
  "cam",
  "cfd",
  "sbs",
  "loan",
  "quest",
]);

const COMMON_BRANDS = [
  "paypal",
  "google",
  "microsoft",
  "apple",
  "amazon",
  "netflix",
  "instagram",
  "facebook",
  "whatsapp",
  "telegram",
  "chase",
  "bankofamerica",
  "wellsfargo",
  "citibank",
  "sbi",
  "hdfcbank",
  "icicibank",
  "axisbank",
  "paytm",
  "phonepe",
  "usps",
  "fedex",
  "dhl",
  "irs",
];

const OFFICIAL_DOMAINS = {
  paypal: ["paypal.com"],
  google: ["google.com"],
  microsoft: ["microsoft.com", "live.com", "office.com", "outlook.com"],
  apple: ["apple.com", "icloud.com"],
  amazon: ["amazon.com", "amazon.in", "amazon.co.uk"],
  netflix: ["netflix.com"],
  instagram: ["instagram.com"],
  facebook: ["facebook.com", "fb.com"],
  whatsapp: ["whatsapp.com"],
  telegram: ["telegram.org", "t.me"],
  chase: ["chase.com"],
  bankofamerica: ["bankofamerica.com"],
  wellsfargo: ["wellsfargo.com"],
  citibank: ["citi.com", "citibank.com"],
  sbi: ["onlinesbi.sbi", "sbi.co.in"],
  hdfcbank: ["hdfcbank.com"],
  icicibank: ["icicibank.com"],
  axisbank: ["axisbank.com"],
  paytm: ["paytm.com"],
  phonepe: ["phonepe.com"],
  usps: ["usps.com"],
  fedex: ["fedex.com"],
  dhl: ["dhl.com", "dhl.de"],
  irs: ["irs.gov"],
};

const PHISHING_KEYWORDS = [
  "login",
  "signin",
  "verify",
  "verification",
  "secure",
  "account",
  "update",
  "kyc",
  "suspend",
  "unlock",
  "password",
  "reset",
  "wallet",
  "refund",
  "invoice",
  "bonus",
  "claim",
];

function getRootDomain(hostname) {
  const parts = hostname.toLowerCase().replace(/\.$/, "").split(".");
  if (parts.length <= 2) return parts.join(".");
  const lastTwo = parts.slice(-2).join(".");
  const multiPartTlds = new Set(["co.uk", "co.in", "org.in", "gov.in", "com.au", "co.jp"]);
  if (multiPartTlds.has(lastTwo) && parts.length >= 3) {
    return parts.slice(-3).join(".");
  }
  return lastTwo;
}

function normalizeLookalikes(str) {
  return str
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "l")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/vv/g, "w")
    .replace(/rn/g, "m");
}

function hasMixedOrNonAsciiScript(host) {
  return /[^\x00-\x7F]/.test(host);
}

function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (Math.abs(m - n) > 2) return 3;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
  }
  return dp[m][n];
}

function makeFinding(id, title, severity, summary, evidence, origin = "observed") {
  return {
    id,
    title,
    category: "url",
    severity,
    origin,
    summary,
    evidence,
    sourceRef: null,
  };
}

export async function analyzeUrls(rawUrls = [], { probeRemote = true } = {}) {
  const uniqueUrls = [...new Set(rawUrls.map((u) => String(u).trim()).filter(Boolean))].slice(0, 5);
  const findings = [];
  const sources = [];
  const unknowns = [];
  const urlSummaries = [];
  let riskDelta = 0;
  let seq = 1;

  for (const rawUrl of uniqueUrls) {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Malformed URL syntax",
          "low",
          "The submitted link could not be parsed as a valid absolute URL.",
          rawUrl
        )
      );
      urlSummaries.push({ url: rawUrl, valid: false, error: "Malformed URL" });
      continue;
    }

    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
    const rootDomain = net.isIP(host) ? host : getRootDomain(host);
    const tld = net.isIP(host) ? null : host.split(".").pop();
    const subdomains = net.isIP(host) ? [] : host.split(".").slice(0, -2);
    const pathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();

    const summaryItem = {
      url: parsed.toString(),
      valid: true,
      protocol: parsed.protocol,
      hostname: host,
      rootDomain,
      tld,
      probe: null,
    };

    // 1. Protocol & transport
    if (parsed.protocol !== "https:") {
      if (parsed.protocol === "http:") {
        riskDelta += 14;
        findings.push(
          makeFinding(
            `url-${seq++}`,
            "Unencrypted HTTP link",
            "moderate",
            "This link uses plain HTTP instead of HTTPS, offering no transport encryption or certificate verification.",
            parsed.toString()
          )
        );
      } else {
        riskDelta += 25;
        findings.push(
          makeFinding(
            `url-${seq++}`,
            "Non-standard URL scheme",
            "high",
            `The link uses "${parsed.protocol}" rather than HTTP/HTTPS. TrustLens blocked fetching it.`,
            parsed.toString()
          )
        );
      }
    }

    // 2. Embedded credentials
    if (parsed.username || parsed.password) {
      riskDelta += 32;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Embedded credentials in URL",
          "high",
          "URLs containing '@' credentials are commonly used to disguise the real destination domain.",
          parsed.toString()
        )
      );
    }

    // 3. IP-based host
    if (net.isIP(host) !== 0) {
      const isPrivate = isBlockedIp(host);
      riskDelta += isPrivate ? 28 : 22;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          isPrivate ? "Private or loopback IP URL" : "Direct IP-based URL",
          "high",
          isPrivate
            ? "The URL targets a local, private, or reserved IP address. Remote probing was blocked for safety."
            : "Legitimate consumer services rarely send links pointing directly to a raw IP address instead of a registered domain.",
          host
        )
      );
    } else if (isBlockedHostname(host)) {
      riskDelta += 20;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Internal or reserved hostname",
          "moderate",
          "This hostname refers to a local or internal network resource. Remote probing was blocked.",
          host
        )
      );
    }

    // 4. Non-standard port
    if (parsed.port && !["80", "443"].includes(parsed.port)) {
      riskDelta += 10;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Non-standard port specified",
          "low",
          `The URL targets port ${parsed.port} instead of standard web ports (80/443).`,
          `${host}:${parsed.port}`
        )
      );
    }

    // 5. Punycode & homoglyph signals
    if (host.includes("xn--") || hasMixedOrNonAsciiScript(host)) {
      riskDelta += 28;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Punycode or Unicode homoglyph risk",
          "high",
          "The domain contains internationalized (IDN/punycode) characters, which can visually imitate familiar ASCII brand domains.",
          host
        )
      );
    }

    // 6. URL shortener
    if (URL_SHORTENERS.has(rootDomain)) {
      riskDelta += 15;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Shortened URL hides final destination",
          "moderate",
          `The link uses URL shortener "${rootDomain}", masking where the user will actually land.`,
          parsed.toString()
        )
      );
    }

    // 7. Unusual / high-abuse TLD
    if (tld && SUSPICIOUS_TLDS.has(tld)) {
      riskDelta += 14;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          `Unusual top-level domain (.${tld})`,
          "moderate",
          `Domains ending in .${tld} appear frequently in low-cost phishing campaigns, though this alone does not prove malice.`,
          host
        )
      );
    }

    // 8. Subdomain depth, hyphens & length
    if (subdomains.length >= 3) {
      riskDelta += 12;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Deeply nested subdomains",
          "moderate",
          `The hostname has ${subdomains.length} subdomain levels, a technique often used to push the true root domain out of view on mobile.`,
          host
        )
      );
    }

    const hyphenCount = (host.match(/-/g) || []).length;
    if (hyphenCount >= 3 || parsed.toString().length > 140) {
      riskDelta += 8;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Obfuscated or unusually long URL structure",
          "low",
          "Excessive hyphens or URL length can make it harder for recipients to verify the authentic destination.",
          parsed.toString().slice(0, 120)
        )
      );
    }

    // 9. Typosquatting & brand-in-subdomain checks
    if (!net.isIP(host)) {
      const rootLabel = rootDomain.split(".")[0] || "";
      const normalizedRoot = normalizeLookalikes(rootLabel);
      const normalizedHost = normalizeLookalikes(host);

      for (const brand of COMMON_BRANDS) {
        const officialList = OFFICIAL_DOMAINS[brand] || [];
        if (officialList.includes(rootDomain)) continue;

        if (normalizedHost.includes(brand) && !officialList.includes(rootDomain)) {
          riskDelta += 32;
          findings.push(
            makeFinding(
              `url-${seq++}`,
              `Possible "${brand}" brand impersonation`,
              "high",
              `The hostname contains "${brand}" outside its known official domain (${officialList.join(", ")}).`,
              `Observed root domain: ${rootDomain}`
            )
          );
          break;
        }

        if (
          brand.length >= 5 &&
          rootLabel.length >= 5 &&
          levenshtein(normalizedRoot, brand) === 1
        ) {
          riskDelta += 28;
          findings.push(
            makeFinding(
              `url-${seq++}`,
              `Lookalike domain close to "${brand}"`,
              "high",
              `The root domain label "${rootLabel}" differs by one character or lookalike substitution from "${brand}".`,
              `Observed: ${rootDomain} vs official: ${officialList.join(", ")}`
            )
          );
          break;
        }
      }
    }

    // 10. Phishing path keywords
    const matchedKeywords = PHISHING_KEYWORDS.filter((kw) =>
      pathAndQuery.includes(kw)
    );
    if (matchedKeywords.length >= 2) {
      riskDelta += 14;
      findings.push(
        makeFinding(
          `url-${seq++}`,
          "Sensitive account keywords in URL path",
          "moderate",
          "The URL path references account verification, login, or payment actions.",
          `Matched terms: ${matchedKeywords.slice(0, 6).join(", ")}`
        )
      );
    }

    // 11. Safe remote metadata probe (SSRF-guarded)
    if (probeRemote) {
      const probe = await safeFetchMetadata(parsed.toString());
      summaryItem.probe = probe;

      if (probe.fetched) {
        sources.push({
          label: `Safe metadata probe (${host})`,
          url: probe.finalUrl,
          origin: "external",
          retrievedAt: new Date().toISOString(),
          note: `HTTP ${probe.statusCode} · ${probe.contentType}${probe.title ? ` · "${probe.title}"` : ""}`,
        });

        if (probe.redirectChain?.length > 0) {
          const finalRoot = getRootDomain(new URL(probe.finalUrl).hostname);
          const crossDomain = finalRoot !== rootDomain;
          if (crossDomain) riskDelta += 12;
          findings.push(
            makeFinding(
              `url-${seq++}`,
              crossDomain ? "Cross-domain redirect detected" : "URL redirects observed",
              crossDomain ? "moderate" : "info",
              `Followed ${probe.redirectChain.length} redirect(s) safely to ${probe.finalUrl}.`,
              probe.redirectChain.map((r) => `${r.status}: ${r.from} -> ${r.to}`).join("\n"),
              "external"
            )
          );
        }

        if (probe.tlsInfo && !probe.tlsInfo.authorized) {
          riskDelta += 20;
          findings.push(
            makeFinding(
              `url-${seq++}`,
              "TLS certificate could not be verified",
              "high",
              "The HTTPS connection did not pass standard certificate validation.",
              `Issuer: ${probe.tlsInfo.issuer || "Unknown"}`,
              "external"
            )
          );
        } else if (probe.tlsInfo?.issuer) {
          findings.push(
            makeFinding(
              `url-${seq++}`,
              "HTTPS certificate observed",
              "info",
              "A valid TLS certificate was presented during the metadata probe. Note: HTTPS alone does not prove a site is trustworthy.",
              `Issuer: ${probe.tlsInfo.issuer}`,
              "external"
            )
          );
        }
      } else {
        unknowns.push(
          `Remote metadata for "${host}" was not retrieved: ${probe.reason}`
        );
        findings.push(
          makeFinding(
            `url-${seq++}`,
            probe.blocked ? "Remote fetch blocked by SSRF guard" : "Remote host metadata unavailable",
            probe.blocked ? "moderate" : "info",
            probe.reason,
            parsed.toString(),
            "observed"
          )
        );
      }
    } else {
      unknowns.push(`Live HTTP metadata was not fetched for "${host}".`);
    }

    urlSummaries.push(summaryItem);
  }

  unknowns.push(
    "Domain registration age (WHOIS/RDAP), third-party threat-intelligence blocklists, and live browser rendering are not connected in this build."
  );

  return {
    checkedCount: uniqueUrls.length,
    riskDelta: Math.min(75, riskDelta),
    findings,
    sources,
    unknowns,
    urls: urlSummaries,
  };
}
