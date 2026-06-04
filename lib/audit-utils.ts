import type { AuditCheck, CheckStatus } from "./types";

export const FETCH_TIMEOUT_MS = 20000;
export const USER_AGENT =
  "Mozilla/5.0 (compatible; SEOAuditBot/2.0; +https://courseandcontent.com/bot)";

export function normalizeUrl(input: string): URL {
  const trimmed = input.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  const url = new URL(withProtocol);
  if (!["http:", "https:"].includes(url.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }
  return url;
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        ...(options.headers as Record<string, string>),
      },
      redirect: "follow",
    });
  } finally {
    clearTimeout(timeout);
  }
}

export function buildCheck(
  id: string,
  name: string,
  category: AuditCheck["category"],
  status: CheckStatus,
  issues: string[],
  recommendations: string[],
  details?: AuditCheck["details"]
): AuditCheck {
  return { id, name, category, status, issues, recommendations, details };
}

export function scoreFromChecks(checks: AuditCheck[]): number {
  if (checks.length === 0) return 0;
  const weights = { pass: 100, warning: 60, fail: 0 };
  const total = checks.reduce((sum, c) => sum + weights[c.status], 0);
  return Math.round(total / checks.length);
}

export function overallScore(
  seo: number,
  performance: number,
  technical: number,
  security: number
): number {
  return Math.round((seo + performance + technical + security) / 4);
}

export function estimatedPerformanceScore(
  responseTimeMs: number,
  pageSizeKb: number
): number {
  let score = 100;
  if (responseTimeMs > 3000) score -= 40;
  else if (responseTimeMs > 1500) score -= 25;
  else if (responseTimeMs > 800) score -= 10;
  if (pageSizeKb > 3000) score -= 35;
  else if (pageSizeKb > 1500) score -= 20;
  else if (pageSizeKb > 800) score -= 10;
  return Math.max(0, Math.min(100, score));
}

export function getHeader(
  headers: Headers,
  name: string
): string | null {
  return headers.get(name) ?? headers.get(name.toLowerCase());
}
