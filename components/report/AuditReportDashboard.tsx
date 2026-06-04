"use client";

import { useState } from "react";
import type { AuditResult, ReportTabId } from "@/lib/types";
import ReportTabNav from "./ReportTabNav";
import OverviewTab from "./tabs/OverviewTab";
import CategoryChecksTab from "./tabs/CategoryChecksTab";
import PerformanceTab from "./tabs/PerformanceTab";
import RecommendationsTab from "./tabs/RecommendationsTab";

interface AuditReportDashboardProps {
  result: AuditResult;
  onExportPdf: () => void;
}

export default function AuditReportDashboard({
  result,
  onExportPdf,
}: AuditReportDashboardProps) {
  const [activeTab, setActiveTab] = useState<ReportTabId>("overview");

  return (
    <section
      id="audit-results"
      className="border-t border-slate-200 bg-slate-50"
    >
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-medium text-blue-600">Audit complete</p>
            <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
              Website Audit Report
            </h2>
            <p className="mt-1 truncate text-sm text-slate-500">{result.url}</p>
          </div>
          <button
            type="button"
            onClick={onExportPdf}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              aria-hidden
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            Download PDF Report
          </button>
        </div>
      </div>

      <ReportTabNav
        active={activeTab}
        onChange={setActiveTab}
        counts={{ recommendations: result.recommendations.length }}
      />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {activeTab === "overview" && <OverviewTab result={result} />}
        {activeTab === "seo" && (
          <CategoryChecksTab
            title="SEO Audit"
            description="On-page elements that influence rankings and click-through rates."
            score={result.seoScore}
            checks={result.seo}
          />
        )}
        {activeTab === "performance" && <PerformanceTab result={result} />}
        {activeTab === "technical" && (
          <CategoryChecksTab
            title="Technical Audit"
            description="Crawlability, indexing, HTTPS, and structured data."
            score={result.technicalScore}
            checks={result.technical}
          />
        )}
        {activeTab === "security" && (
          <CategoryChecksTab
            title="Security Audit"
            description="SSL, HSTS, and headers that protect users and trust signals."
            score={result.securityScore}
            checks={result.security}
          />
        )}
        {activeTab === "recommendations" && (
          <RecommendationsTab result={result} />
        )}
      </div>
    </section>
  );
}
