interface ScoreRingProps {
  score: number;
  size?: "sm" | "md" | "lg";
  label?: string;
  sublabel?: string;
}

const sizes = {
  sm: { dim: 72, stroke: 6, text: "text-lg" },
  md: { dim: 100, stroke: 8, text: "text-2xl" },
  lg: { dim: 140, stroke: 10, text: "text-4xl" },
};

function scoreColor(score: number): string {
  if (score >= 80) return "text-emerald-600";
  if (score >= 50) return "text-amber-600";
  return "text-red-600";
}

function ringStroke(score: number): string {
  if (score >= 80) return "stroke-emerald-500";
  if (score >= 50) return "stroke-amber-500";
  return "stroke-red-500";
}

export default function ScoreRing({
  score,
  size = "md",
  label,
  sublabel,
}: ScoreRingProps) {
  const { dim, stroke, text } = sizes[size];
  const r = (dim - stroke) / 2 - 4;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (score / 100) * circumference;
  const center = dim / 2;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg
          width={dim}
          height={dim}
          className="-rotate-90"
          aria-hidden
        >
          <circle
            cx={center}
            cy={center}
            r={r}
            fill="none"
            strokeWidth={stroke}
            className="stroke-slate-100"
          />
          <circle
            cx={center}
            cy={center}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`transition-all duration-700 ${ringStroke(score)}`}
          />
        </svg>
        <span
          className={`absolute inset-0 flex items-center justify-center font-bold ${text} ${scoreColor(score)}`}
        >
          {score}
        </span>
      </div>
      {label && (
        <p className="mt-2 text-sm font-semibold text-slate-700">{label}</p>
      )}
      {sublabel && (
        <p className="text-xs text-slate-400">{sublabel}</p>
      )}
    </div>
  );
}
