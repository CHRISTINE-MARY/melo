import { formatNutrient, num } from "@/lib/format";

interface Props {
  label: string;
  unit: string;
  consumed: number;
  target: number;
  remaining?: number;
  exceeded?: number;
  /** Limits (added sugar, sodium) are maximums rather than goals. */
  isLimit: boolean;
  highlight?: boolean;
  compact?: boolean;
}

export function NutrientProgress({ label, unit, consumed, target, remaining, exceeded, isLimit, highlight, compact }: Props) {
  const ratio = target > 0 ? consumed / target : 0;
  const over = exceeded ?? Math.max(0, consumed - target);
  const left = remaining ?? Math.max(0, target - consumed);

  let barColor = "bg-emerald-500";
  let status: { text: string; tone: string };
  if (isLimit) {
    if (over > 0) {
      barColor = "bg-red-500";
      status = { text: `${formatNutrient(over, unit)} over limit`, tone: "text-red-700" };
    } else {
      barColor = ratio >= 0.8 ? "bg-amber-500" : "bg-sky-500";
      status = { text: `${formatNutrient(left, unit)} left of max`, tone: ratio >= 0.8 ? "text-amber-700" : "text-stone-500" };
    }
  } else if (over > 0 && (label === "Calories" || label === "Fat")) {
    barColor = "bg-amber-500";
    status = { text: `${formatNutrient(over, unit)} over target`, tone: "text-amber-700" };
  } else if (over > 0) {
    // Going past a protein/fiber goal isn't a problem.
    barColor = "bg-emerald-600";
    status = { text: `Target met (+${formatNutrient(over, unit)})`, tone: "text-emerald-700" };
  } else if (left === 0) {
    status = { text: "Target met", tone: "text-emerald-700" };
  } else {
    status = { text: `${formatNutrient(left, unit)} to go`, tone: "text-stone-500" };
  }

  return (
    <div className={`${compact ? "" : "rounded-xl border border-stone-200 bg-white p-4"} ${highlight ? "ring-1 ring-emerald-300" : ""}`}>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-medium text-stone-700">
          {label}
          {isLimit && <span className="ml-1 text-xs font-normal text-stone-400">(limit)</span>}
        </span>
        {highlight && <span className="text-[11px] font-medium text-emerald-700">Focus</span>}
      </div>
      <p className="mt-1 text-stone-900">
        <span className="text-xl font-semibold tabular-nums">{num(consumed, unit === "g" ? 1 : 0)}</span>
        <span className="text-sm text-stone-500 tabular-nums"> / {formatNutrient(target, unit)}</span>
      </p>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-stone-100"
        role="progressbar"
        aria-label={`${label} ${isLimit ? "of daily maximum" : "of daily target"}`}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={consumed}
      >
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(100, ratio * 100)}%` }} />
      </div>
      <p className={`mt-1.5 text-xs ${status.tone}`}>{status.text}</p>
    </div>
  );
}
