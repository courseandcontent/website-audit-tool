import type {
  AuditCheck,
  PerformanceMetrics,
  Recommendation,
  RecommendationPriority,
} from "./types";

const CHECK_PRIORITY: Record<string, RecommendationPriority> = {
  ssl: "critical",
  https: "critical",
  "title-tag": "critical",
  indexability: "critical",
  "meta-description": "high",
  "h1-count": "high",
  "canonical-tag": "high",
  "robots-txt": "high",
  sitemap: "high",
  hsts: "high",
  "content-security-policy": "high",
  redirects: "medium",
  "open-graph": "medium",
  "twitter-cards": "medium",
  "image-alt": "medium",
  "structured-data": "medium",
  "security-headers": "medium",
  "x-frame-options": "medium",
  "h2-count": "low",
  "internal-links": "low",
  "external-links": "low",
};

function priorityForCheck(
  check: AuditCheck
): RecommendationPriority | null {
  if (check.status === "pass" && check.issues.length === 0) {
    const improvement = check.recommendations.find((r) =>
      /consider|improve|optional|maintain/i.test(r)
    );
    if (!improvement) return null;
    return "low";
  }

  const base = CHECK_PRIORITY[check.id] ?? "medium";
  if (check.status === "fail") {
    if (base === "low") return "medium";
    if (base === "medium") return "high";
    return base;
  }
  if (check.status === "warning") {
    if (base === "critical") return "critical";
    if (base === "high") return "high";
    return "medium";
  }
  return "low";
}

export function generateRecommendations(
  seo: AuditCheck[],
  technical: AuditCheck[],
  security: AuditCheck[],
  performance: PerformanceMetrics
): Recommendation[] {
  const allChecks = [...seo, ...technical, ...security];
  const recs: Recommendation[] = [];
  let idx = 0;

  for (const check of allChecks) {
    const priority = priorityForCheck(check);
    if (!priority) continue;

    const primaryIssue = check.issues[0];
    const primaryRec = check.recommendations[0];
    if (!primaryIssue && !primaryRec) continue;

    recs.push({
      id: `rec-${++idx}`,
      priority,
      title: primaryIssue ?? `Improve ${check.name}`,
      description:
        check.recommendations.join(" ") ||
        primaryIssue ||
        `Review and optimize ${check.name}.`,
      category: check.category,
      checkId: check.id,
    });
  }

  if (performance.score < 50) {
    recs.push({
      id: `rec-${++idx}`,
      priority: "critical",
      title: "Poor performance score",
      description:
        performance.note ??
        "Optimize images, reduce JavaScript, enable caching, and improve Core Web Vitals (LCP, CLS, INP).",
      category: "performance",
    });
  } else if (performance.score < 75) {
    recs.push({
      id: `rec-${++idx}`,
      priority: "high",
      title: "Performance needs improvement",
      description:
        "Focus on LCP, CLS, and INP. Compress assets, lazy-load below-the-fold content, and use a CDN.",
      category: "performance",
    });
  } else if (performance.score < 90) {
    recs.push({
      id: `rec-${++idx}`,
      priority: "medium",
      title: "Fine-tune page speed",
      description:
        "You're close to excellent performance. Audit unused CSS/JS and preload critical resources.",
      category: "performance",
    });
  }

  const order: RecommendationPriority[] = [
    "critical",
    "high",
    "medium",
    "low",
  ];

  return recs.sort(
    (a, b) => order.indexOf(a.priority) - order.indexOf(b.priority)
  );
}

export function groupRecommendations(
  recommendations: Recommendation[]
): Record<RecommendationPriority, Recommendation[]> {
  return {
    critical: recommendations.filter((r) => r.priority === "critical"),
    high: recommendations.filter((r) => r.priority === "high"),
    medium: recommendations.filter((r) => r.priority === "medium"),
    low: recommendations.filter((r) => r.priority === "low"),
  };
}
