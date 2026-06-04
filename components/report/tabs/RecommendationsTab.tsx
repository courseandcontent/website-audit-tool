import { groupRecommendations } from "@/lib/recommendations";
import type { AuditResult, RecommendationPriority } from "@/lib/types";

const PRIORITY_CONFIG: Record<
  RecommendationPriority,
  { label: string; className: string; border: string }
> = {
  critical: {
    label: "Critical",
    className: "bg-red-600 text-white",
    border: "border-red-200 bg-red-50/50",
  },
  high: {
    label: "High Priority",
    className: "bg-orange-500 text-white",
    border: "border-orange-200 bg-orange-50/40",
  },
  medium: {
    label: "Medium Priority",
    className: "bg-amber-500 text-white",
    border: "border-amber-200 bg-amber-50/40",
  },
  low: {
    label: "Low Priority",
    className: "bg-slate-500 text-white",
    border: "border-slate-200 bg-slate-50",
  },
};

interface RecommendationsTabProps {
  result: AuditResult;
}

export default function RecommendationsTab({ result }: RecommendationsTabProps) {
  const grouped = groupRecommendations(result.recommendations);
  const order: RecommendationPriority[] = [
    "critical",
    "high",
    "medium",
    "low",
  ];

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-xl font-bold text-slate-900">
          Prioritized Recommendations
        </h3>
        <p className="mt-1 text-sm text-slate-600">
          Action items sorted by impact — address critical and high priority
          issues first.
        </p>
      </div>

      {result.recommendations.length === 0 ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <p className="text-lg font-semibold text-emerald-800">
            Excellent work!
          </p>
          <p className="mt-2 text-sm text-emerald-700">
            No major recommendations. Continue monitoring performance and content.
          </p>
        </div>
      ) : (
        order.map((priority) => {
          const items = grouped[priority];
          if (items.length === 0) return null;
          const config = PRIORITY_CONFIG[priority];
          return (
            <section key={priority} className={`rounded-2xl border p-6 ${config.border}`}>
              <div className="mb-4 flex items-center gap-3">
                <span
                  className={`rounded-lg px-3 py-1 text-xs font-bold uppercase tracking-wide ${config.className}`}
                >
                  {config.label}
                </span>
                <span className="text-sm text-slate-500">
                  {items.length} item{items.length !== 1 ? "s" : ""}
                </span>
              </div>
              <ul className="space-y-4">
                {items.map((rec) => (
                  <li
                    key={rec.id}
                    className="rounded-xl border border-white/80 bg-white p-4 shadow-sm"
                  >
                    <p className="font-semibold text-slate-900">{rec.title}</p>
                    <p className="mt-1 text-sm text-slate-600">
                      {rec.description}
                    </p>
                    <span className="mt-2 inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600">
                      {rec.category}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
