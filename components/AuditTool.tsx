"use client";

import { useCallback, useState } from "react";
import type { AuditResult } from "@/lib/types";
import { downloadAuditPdf } from "@/lib/pdf-export";
import HeroSection from "./HeroSection";
import AuditReportDashboard from "./report/AuditReportDashboard";
import LeadGenerationSection from "./LeadGenerationSection";

export default function AuditTool() {
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<AuditResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAudit = useCallback(async () => {
    setError(null);
    setIsLoading(true);
    setResult(null);

    try {
      const res = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Audit failed. Please try again.");
      }

      setResult(data as AuditResult);
      requestAnimationFrame(() => {
        document
          .getElementById("audit-results")
          ?.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setIsLoading(false);
    }
  }, [url]);

  return (
    <>
      <HeroSection
        url={url}
        onUrlChange={setUrl}
        onSubmit={runAudit}
        isLoading={isLoading}
        error={error}
      />

      {result && (
        <AuditReportDashboard
          result={result}
          onExportPdf={() => downloadAuditPdf(result)}
        />
      )}

      <div id="lead-form">
        <LeadGenerationSection />
      </div>
    </>
  );
}
