import type { AuditResult } from "@/lib/types";
import ScoreBar from "../ScoreBar";
import ScoreRing from "../ScoreRing";

interface PerformanceTabProps {
  result: AuditResult;
}

function MetricTile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | null;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900">
        {value ?? "—"}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function PerformanceTab({ result }: PerformanceTabProps) {
  const perf = result.performance;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-blue-50/30 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900">
            Performance Audit
          </h3>
          <p className="mt-1 max-w-xl text-sm text-slate-600">
            {perf.source === "pagespeed"
              ? "Powered by Google PageSpeed Insights (mobile)."
              : "Estimated scores — add PAGESPEED_API_KEY for lab metrics."}
          </p>
          {perf.note && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {perf.note}
            </p>
          )}
        </div>
        <ScoreRing
          score={perf.score}
          size="md"
          label="Performance"
          sublabel="/ 100"
        />
      </div>

      <ScoreBar label="Performance Score" score={perf.score} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile
          label="LCP"
          value={perf.lcp}
          hint="Largest Contentful Paint"
        />
        <MetricTile
          label="CLS"
          value={perf.cls}
          hint="Cumulative Layout Shift"
        />
        <MetricTile
          label="INP"
          value={perf.inp}
          hint="Interaction to Next Paint"
        />
        <MetricTile
          label="Speed Index"
          value={perf.speedIndex}
          hint="Visual completeness"
        />
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
        <p className="font-semibold text-slate-900">About Core Web Vitals</p>
        <ul className="mt-3 list-inside list-disc space-y-1">
          <li>LCP: aim for under 2.5s</li>
          <li>CLS: aim for under 0.1</li>
          <li>INP: aim for under 200ms</li>
        </ul>
      </div>
    </div>
  );
}
