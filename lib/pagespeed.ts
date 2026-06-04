import type { PerformanceMetrics } from "./types";
import { estimatedPerformanceScore } from "./audit-utils";

const PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";

function auditMetric(
  lighthouse: Record<string, unknown>,
  id: string
): string | null {
  const audits = lighthouse.audits as Record<
    string,
    { displayValue?: string; numericValue?: number }
  >;
  const audit = audits?.[id];
  if (audit?.displayValue) return audit.displayValue;
  if (typeof audit?.numericValue === "number") {
    if (id.includes("layout-shift")) return audit.numericValue.toFixed(3);
    if (id.includes("paint") || id.includes("index")) {
      return `${(audit.numericValue / 1000).toFixed(2)} s`;
    }
    return `${Math.round(audit.numericValue)} ms`;
  }
  return null;
}

export async function fetchPageSpeedMetrics(
  url: string,
  fallback: { responseTimeMs: number; pageSizeKb: number }
): Promise<PerformanceMetrics> {
  const apiKey = process.env.PAGESPEED_API_KEY?.trim();

  if (!apiKey) {
    return {
      score: estimatedPerformanceScore(
        fallback.responseTimeMs,
        fallback.pageSizeKb
      ),
      lcp: fallback.responseTimeMs > 0 ? `~${fallback.responseTimeMs} ms` : null,
      cls: null,
      inp: null,
      speedIndex: null,
      source: "estimated",
      note: "Add PAGESPEED_API_KEY for Google PageSpeed Insights (LCP, CLS, INP).",
    };
  }

  try {
    const params = new URLSearchParams({
      url,
      strategy: "mobile",
      category: "performance",
      key: apiKey,
    });

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55000);
    let res: Response;
    try {
      res = await fetch(`${PSI_ENDPOINT}?${params}`, {
        signal: controller.signal,
        next: { revalidate: 0 },
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!res.ok) {
      throw new Error(`PageSpeed API returned ${res.status}`);
    }

    const data = await res.json();
    const lighthouse = data.lighthouseResult as Record<string, unknown>;
    const categories = lighthouse.categories as Record<
      string,
      { score?: number }
    >;
    const perfScore = Math.round((categories?.performance?.score ?? 0) * 100);

    const lcp =
      auditMetric(lighthouse, "largest-contentful-paint") ??
      auditMetric(lighthouse, "largest-contentful-paint-element");
    const cls = auditMetric(lighthouse, "cumulative-layout-shift");
    const inp =
      auditMetric(lighthouse, "interaction-to-next-paint") ??
      auditMetric(lighthouse, "experimental-interaction-to-next-paint");
    const speedIndex = auditMetric(lighthouse, "speed-index");

    return {
      score: perfScore,
      lcp,
      cls,
      inp,
      speedIndex,
      source: "pagespeed",
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "PageSpeed request failed";
    return {
      score: estimatedPerformanceScore(
        fallback.responseTimeMs,
        fallback.pageSizeKb
      ),
      lcp: null,
      cls: null,
      inp: null,
      speedIndex: null,
      source: "estimated",
      note: `PageSpeed unavailable (${message}). Showing estimated score.`,
    };
  }
}
