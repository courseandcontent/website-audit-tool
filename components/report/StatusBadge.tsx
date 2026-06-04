import type { CheckStatus } from "@/lib/types";

const styles: Record<CheckStatus, string> = {
  pass: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  warning: "bg-amber-50 text-amber-800 ring-amber-600/20",
  fail: "bg-red-50 text-red-700 ring-red-600/20",
};

const labels: Record<CheckStatus, string> = {
  pass: "Pass",
  warning: "Warning",
  fail: "Fail",
};

export default function StatusBadge({ status }: { status: CheckStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
