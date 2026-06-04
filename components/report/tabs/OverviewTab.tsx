import type { AuditResult } from "@/lib/types";
import ScoreBar from "../ScoreBar";
import ScoreRing from "../ScoreRing";

interface OverviewTabProps {
  result: AuditResult;
}

export default function OverviewTab({ result }: OverviewTabProps) {
  const passCount = [...result.seo, ...result.technical, ...result.security].filter(
    (c) => c.status === "pass"
  ).length;
  const totalChecks =
    result.seo.length + result.technical.length + result.security.length;
  const failCount = [...result.seo, ...result.technical, ...result.security].filter(
    (c) => c.status === "fail"
  ).length;

  return (
    <div className="space-y-8">
      <div className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-center">
        <div className="flex justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-8">
          <ScoreRing
            score={result.overallScore}
            size="lg"
            label="Overall Score"
            sublabel="Out of 100"
          />
        </div>
        <div className="space-y-5">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Score breakdown</h3>
            <p className="mt-1 text-sm text-slate-500">
              Weighted across SEO, performance, technical, and security audits.
            </p>
          </div>
          <ScoreBar label="SEO" score={result.seoScore} />
          <ScoreBar label="Performance" score={result.performanceScore} />
          <ScoreBar label="Technical" score={result.technicalScore} />
          <ScoreBar label="Security" score={result.securityScore} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "SEO", score: result.seoScore },
          { label: "Performance", score: result.performanceScore },
          { label: "Technical", score: result.technicalScore },
          { label: "Security", score: result.securityScore },
        ].map((item) => (
          <div
            key={item.label}
            className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <ScoreRing score={item.score} size="sm" label={item.label} />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
          <p className="text-3xl font-bold text-emerald-600">{passCount}</p>
          <p className="mt-1 text-sm text-slate-500">Checks passed</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
          <p className="text-3xl font-bold text-red-600">{failCount}</p>
          <p className="mt-1 text-sm text-slate-500">Critical issues</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm">
          <p className="text-3xl font-bold text-slate-900">{totalChecks}</p>
          <p className="mt-1 text-sm text-slate-500">Total checks</p>
        </div>
      </div>

      <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5">
        <p className="text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Audited URL:</span>{" "}
          <a
            href={result.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-600 hover:underline"
          >
            {result.finalUrl}
          </a>
        </p>
        <p className="mt-2 text-sm text-slate-500">
          {new Date(result.auditedAt).toLocaleString()} · {result.responseTimeMs}
          ms · {result.pageSizeKb} KB HTML
        </p>
      </div>
    </div>
  );
}
