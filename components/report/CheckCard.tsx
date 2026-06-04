import type { AuditCheck } from "@/lib/types";
import StatusBadge from "./StatusBadge";

export default function CheckCard({ check }: { check: AuditCheck }) {
  return (
    <div className="rounded-xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h4 className="font-semibold text-slate-900">{check.name}</h4>
          {check.details && Object.keys(check.details).length > 0 && (
            <dl className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
              {Object.entries(check.details).map(([key, val]) => (
                <div key={key} className="flex gap-1">
                  <dt className="font-medium capitalize">{key}:</dt>
                  <dd>{String(val)}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        <StatusBadge status={check.status} />
      </div>

      {check.issues.length > 0 && (
        <div className="mt-4 rounded-lg bg-red-50/80 px-3 py-2.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
            Issues
          </p>
          <ul className="mt-1.5 space-y-1">
            {check.issues.map((issue, i) => (
              <li key={i} className="text-sm text-red-900/90">
                {issue}
              </li>
            ))}
          </ul>
        </div>
      )}

      {check.recommendations.length > 0 && (
        <div
          className={`${check.issues.length > 0 ? "mt-3" : "mt-4"} rounded-lg bg-blue-50/60 px-3 py-2.5`}
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
            Recommendations
          </p>
          <ul className="mt-1.5 space-y-1">
            {check.recommendations.map((rec, i) => (
              <li key={i} className="text-sm text-slate-700">
                {rec}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
