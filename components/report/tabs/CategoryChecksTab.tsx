import type { AuditCheck } from "@/lib/types";
import CheckCard from "../CheckCard";
import ScoreRing from "../ScoreRing";

interface CategoryChecksTabProps {
  title: string;
  description: string;
  score: number;
  checks: AuditCheck[];
}

export default function CategoryChecksTab({
  title,
  description,
  score,
  checks,
}: CategoryChecksTabProps) {
  const passed = checks.filter((c) => c.status === "pass").length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-6 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-slate-50 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900">{title}</h3>
          <p className="mt-1 max-w-xl text-sm text-slate-600">{description}</p>
          <p className="mt-3 text-sm text-slate-500">
            {passed} of {checks.length} checks passed
          </p>
        </div>
        <ScoreRing score={score} size="md" />
      </div>
      <div className="grid gap-4">
        {checks.map((check) => (
          <CheckCard key={check.id} check={check} />
        ))}
      </div>
    </div>
  );
}
