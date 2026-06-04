import type { ReportTabId } from "@/lib/types";

const TABS: { id: ReportTabId; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "seo", label: "SEO" },
  { id: "performance", label: "Performance" },
  { id: "technical", label: "Technical" },
  { id: "security", label: "Security" },
  { id: "recommendations", label: "Recommendations" },
];

interface ReportTabNavProps {
  active: ReportTabId;
  onChange: (tab: ReportTabId) => void;
  counts?: Partial<Record<ReportTabId, number>>;
}

export default function ReportTabNav({
  active,
  onChange,
  counts,
}: ReportTabNavProps) {
  return (
    <div className="border-b border-slate-200 bg-white">
      <nav
        className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 sm:px-6"
        aria-label="Report sections"
      >
        {TABS.map((tab) => {
          const isActive = active === tab.id;
          const count = counts?.[tab.id];
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChange(tab.id)}
              className={`relative shrink-0 border-b-2 px-4 py-4 text-sm font-medium transition ${
                isActive
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800"
              }`}
            >
              {tab.label}
              {count !== undefined && count > 0 && tab.id === "recommendations" && (
                <span
                  className={`ml-2 rounded-full px-2 py-0.5 text-xs ${
                    isActive
                      ? "bg-blue-100 text-blue-700"
                      : "bg-slate-100 text-slate-600"
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
