import dns from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import net from "node:net";

const MAX_REDIRECTS = 3;
const REQUEST_TIMEOUT_MS = 5000;
const MAX_BODY_BYTES = 64 * 1024; // 64 KB metadata probe limit

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "ip6-localhost",
  "ip6-loopback",
  "metadata.google.internal",
  "metadata",
]);

function ipv4ToInt(ip) {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return null;
  }
  return ((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3];
}

function isPrivateIPv4(ip) {
  const num = ipv4ToInt(ip);
  if (num === null) return true; // Fail closed

  const ranges = [
    ["0.0.0.0", "0.255.255.255"],       // "This host" / unspecified
    ["10.0.0.0", "10.255.255.255"],     // RFC1918 private
    ["100.64.0.0", "100.127.255.255"],  // CGNAT (RFC6598)
    ["127.0.0.0", "127.255.255.255"],   // Loopback
    ["169.254.0.0", "169.254.255.255"], // Link-local & cloud metadata
    ["172.16.0.0", "172.31.255.255"],   // RFC1918 private
    ["192.0.0.0", "192.0.0.255"],       // IETF protocol assignments
    ["192.0.2.0", "192.0.2.255"],       // TEST-NET-1
    ["192.168.0.0", "192.168.255.255"], // RFC1918 private
    ["198.18.0.0", "198.19.255.255"],   // Benchmarking
    ["198.51.100.0", "198.51.100.255"], // TEST-NET-2
    ["203.0.113.0", "203.0.113.255"],   // TEST-NET-3
    ["224.0.0.0", "255.255.255.255"],   // Multicast & reserved
  ];

  for (const [start, end] of ranges) {
    if (num >= ipv4ToInt(start) && num <= ipv4ToInt(end)) {
      return true;
    }
  }
  return false;
}

function normalizeIPv6(rawIp) {
  return rawIp.toLowerCase().replace(/^\[|\]$/g, "").split("%")[0];
}

export function isBlockedIp(rawIp) {
  const ip = normalizeIPv6(rawIp);
  const ipVersion = net.isIP(ip);
  if (ipVersion === 4) return isPrivateIPv4(ip);
  if (ipVersion !== 6) return true; // Fail closed

  // Loopback & unspecified
  if (ip === "::" || ip === "::1" || ip === "0:0:0:0:0:0:0:1" || ip === "0:0:0:0:0:0:0:0") {
    return true;
  }

  // IPv4-mapped IPv6 (e.g., ::ffff:127.0.0.1 or ::ffff:7f00:1)
  if (ip.startsWith("::ffff:")) {
    const tail = ip.slice("::ffff:".length);
    if (net.isIP(tail) === 4) return isPrivateIPv4(tail);
    const hexParts = tail.split(":");
    if (hexParts.length === 2) {
      const hi = parseInt(hexParts[0], 16);
      const lo = parseInt(hexParts[1], 16);
      if (!Number.isNaN(hi) && !Number.isNaN(lo)) {
        const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
        return isPrivateIPv4(ipv4);
      }
    }
    return true;
  }

  // Unique local addresses (fc00::/7), link-local (fe80::/10), multicast (ff00::/8)
  const firstHextet = parseInt(ip.split(":")[0] || "0", 16);
  if (Number.isNaN(firstHextet)) return true;
  if ((firstHextet & 0xfe00) === 0xfc00) return true;
  if ((firstHextet & 0xffc0) === 0xfe80) return true;
  if ((firstHextet & 0xff00) === 0xff00) return true;
  // Documentation prefix 2001:db8::/32
  if (ip.startsWith("2001:db8:") || ip.startsWith("2001:0db8:")) return true;

  return false;
}

export function isBlockedHostname(hostname) {
  const lower = hostname.toLowerCase().replace(/\.$/, "");
  if (!lower) return true;
  if (BLOCKED_HOSTNAMES.has(lower)) return true;
  if (
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.endsWith(".arpa")
  ) {
    return true;
  }
  return false;
}

/**
 * Validates URL scheme, hostname, credentials, and DNS resolution.
 * Returns the validated IP address to pin the connection (prevents DNS rebinding).
 */
export async function validateUrlForFetch(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { allowed: false, reason: "Malformed URL syntax." };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      allowed: false,
      reason: `Blocked URL protocol "${parsed.protocol}". Only http: and https: are permitted.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      allowed: false,
      reason: "Blocked URL containing embedded credentials.",
    };
  }

  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  if (isBlockedHostname(host)) {
    return {
      allowed: false,
      reason: `Blocked reserved or internal hostname "${host}".`,
    };
  }

  // If the host is already an IP literal, check directly
  if (net.isIP(host) !== 0) {
    if (isBlockedIp(host)) {
      return {
        allowed: false,
        reason: `Blocked private, loopback, or reserved IP address (${host}).`,
      };
    }
    return {
      allowed: true,
      url: parsed,
      address: host,
      family: net.isIP(host),
    };
  }

  let records;
  try {
    records = await dns.lookup(host, { all: true, verbatim: true });
  } catch {
    return {
      allowed: false,
      reason: `DNS lookup failed for "${host}". Host could not be resolved.`,
      code: "DNS_FAILED",
    };
  }

  if (!records || records.length === 0) {
    return {
      allowed: false,
      reason: `No DNS records found for "${host}".`,
      code: "DNS_FAILED",
    };
  }

  // Reject if ANY resolved address falls in a blocked/private range
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      return {
        allowed: false,
        reason: `Blocked DNS resolution: "${host}" resolved to a private or reserved IP (${record.address}).`,
        code: "SSRF_BLOCKED",
      };
    }
  }

  return {
    allowed: true,
    url: parsed,
    address: records[0].address,
    family: records[0].family,
    resolvedIps: records.map((r) => r.address),
  };
}

function singlePinnedRequest(target, address, family) {
  return new Promise((resolve, reject) => {
    const isHttps = target.protocol === "https:";
    const transport = isHttps ? https : http;
    const defaultPort = isHttps ? 443 : 80;
    const port = target.port ? Number(target.port) : defaultPort;

    const req = transport.request(
      {
        hostname: address,
        port,
        path: `${target.pathname}${target.search}`,
        method: "GET",
        family,
        timeout: REQUEST_TIMEOUT_MS,
        servername: net.isIP(target.hostname) === 0 ? target.hostname : undefined,
        headers: {
          Host: target.host,
          "User-Agent": "TrustLens-MetadataProbe/1.0 (+safe-read-only)",
          Accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5",
          "Accept-Encoding": "identity",
          Connection: "close",
        },
      },
      (res) => {
        const statusCode = res.statusCode || 0;
        const headers = res.headers || {};
        let totalBytes = 0;
        const chunks = [];
        let truncated = false;

        // Capture minimal TLS peer info for HTTPS
        let tlsInfo = null;
        if (isHttps && res.socket && typeof res.socket.getPeerCertificate === "function") {
          try {
            const cert = res.socket.getPeerCertificate();
            if (cert && Object.keys(cert).length > 0) {
              tlsInfo = {
                authorized: Boolean(res.socket.authorized),
                issuer: cert.issuer?.O || cert.issuer?.CN || null,
                validTo: cert.valid_to || null,
              };
            }
          } catch {
            tlsInfo = null;
          }
        }

        res.on("data", (chunk) => {
          if (totalBytes + chunk.length > MAX_BODY_BYTES) {
            const remaining = MAX_BODY_BYTES - totalBytes;
            if (remaining > 0) chunks.push(chunk.subarray(0, remaining));
            totalBytes = MAX_BODY_BYTES;
            truncated = true;
            req.destroy();
            return;
          }
          chunks.push(chunk);
          totalBytes += chunk.length;
        });

        const finalize = () => {
          resolve({
            statusCode,
            headers,
            body: Buffer.concat(chunks).toString("utf8"),
            bytesRead: totalBytes,
            truncated,
            tlsInfo,
          });
        };

        res.on("end", finalize);
        res.on("close", finalize);
        res.on("error", reject);
      }
    );

    req.on("timeout", () => {
      req.destroy(new Error(`Request timed out after ${REQUEST_TIMEOUT_MS}ms`));
    });
    req.on("error", reject);
    req.end();
  });
}

function extractHtmlTitle(html) {
  const match = String(html || "").match(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i);
  if (!match) return null;
  return match[1].replace(/\s+/g, " ").trim().slice(0, 140) || null;
}

/**
 * Performs an SSRF-safe metadata fetch with strict redirect revalidation,
 * DNS pinning, timeout, and body size cap. Never executes remote content.
 */
export async function safeFetchMetadata(rawUrl) {
  const redirectChain = [];
  let currentUrl = rawUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const check = await validateUrlForFetch(currentUrl);
    if (!check.allowed) {
      return {
        fetched: false,
        blocked: check.code === "SSRF_BLOCKED" || !check.code,
        reason: check.reason,
        code: check.code || "SSRF_BLOCKED",
        redirectChain,
      };
    }

    let response;
    try {
      response = await singlePinnedRequest(check.url, check.address, check.family);
    } catch (err) {
      return {
        fetched: false,
        blocked: false,
        reason: `Safe metadata fetch failed: ${err.message}`,
        code: "FETCH_ERROR",
        resolvedIps: check.resolvedIps || [check.address],
        redirectChain,
      };
    }

    const isRedirect =
      [301, 302, 303, 307, 308].includes(response.statusCode) &&
      typeof response.headers.location === "string";

    if (isRedirect) {
      let nextUrl;
      try {
        nextUrl = new URL(response.headers.location, check.url).toString();
      } catch {
        return {
          fetched: false,
          blocked: true,
          reason: "Invalid redirect target URL.",
          code: "INVALID_REDIRECT",
          redirectChain,
        };
      }

      redirectChain.push({
        from: check.url.toString(),
        to: nextUrl,
        status: response.statusCode,
      });

      if (hop === MAX_REDIRECTS) {
        return {
          fetched: false,
          blocked: false,
          reason: `Stopped after maximum redirect limit (${MAX_REDIRECTS}).`,
          code: "TOO_MANY_REDIRECTS",
          resolvedIps: check.resolvedIps || [check.address],
          redirectChain,
        };
      }

      currentUrl = nextUrl;
      continue;
    }

    const contentType = String(response.headers["content-type"] || "");
    const title = contentType.toLowerCase().includes("html")
      ? extractHtmlTitle(response.body)
      : null;

    return {
      fetched: true,
      finalUrl: check.url.toString(),
      statusCode: response.statusCode,
      contentType: contentType.split(";")[0].trim() || "unknown",
      server: response.headers.server ? String(response.headers.server).slice(0, 80) : null,
      title,
      tlsInfo: response.tlsInfo,
      resolvedIps: check.resolvedIps || [check.address],
      bytesRead: response.bytesRead,
      truncated: response.truncated,
      redirectChain,
    };
  }

  return {
    fetched: false,
    blocked: false,
    reason: "Redirect limit reached.",
    code: "TOO_MANY_REDIRECTS",
    redirectChain,
  };
}
