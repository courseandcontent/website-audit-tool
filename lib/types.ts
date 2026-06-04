export type CheckStatus = "pass" | "fail" | "warning";

export type AuditCategory = "seo" | "technical" | "security" | "performance";

export type RecommendationPriority =
  | "critical"
  | "high"
  | "medium"
  | "low";

export type ReportTabId =
  | "overview"
  | "seo"
  | "performance"
  | "technical"
  | "security"
  | "recommendations";

export interface AuditCheck {
  id: string;
  name: string;
  category: AuditCategory;
  status: CheckStatus;
  issues: string[];
  recommendations: string[];
  details?: Record<string, string | number | boolean>;
}

export interface PerformanceMetrics {
  score: number;
  lcp: string | null;
  cls: string | null;
  inp: string | null;
  speedIndex: string | null;
  source: "pagespeed" | "estimated";
  note?: string;
}

export interface Recommendation {
  id: string;
  priority: RecommendationPriority;
  title: string;
  description: string;
  category: AuditCategory;
  checkId?: string;
}

export interface AuditResult {
  url: string;
  finalUrl: string;
  overallScore: number;
  seoScore: number;
  performanceScore: number;
  technicalScore: number;
  securityScore: number;
  seo: AuditCheck[];
  technical: AuditCheck[];
  security: AuditCheck[];
  performance: PerformanceMetrics;
  recommendations: Recommendation[];
  auditedAt: string;
  responseTimeMs: number;
  pageSizeKb: number;
}

export interface LeadFormData {
  name: string;
  email: string;
  phone: string;
  website: string;
}
