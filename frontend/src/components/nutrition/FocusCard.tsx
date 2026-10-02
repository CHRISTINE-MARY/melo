import { Card } from "@/components/common/Card";
import { formatNutrient, nutrientMeta } from "@/lib/format";
import type { FocusGap } from "@/types/api";

export function FocusCard({ gaps }: { gaps: FocusGap[] }) {
  return (
    <Card className="p-5">
      <h3 className="font-semibold text-stone-900">Your biggest gaps this week</h3>
      {gaps.length === 0 ? (
        <p className="mt-4 text-sm text-stone-500">No gaps — your averages are on track. Nice work.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {gaps.map((gap, i) => {
            const meta = nutrientMeta(gap.nutrient);
            return (
              <li key={gap.nutrient} className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-100 text-xs font-semibold text-amber-800">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-stone-800">{meta.label}</span>
                    <span className="text-sm font-semibold tabular-nums text-amber-700">
                      {gap.gapPercent}% {meta.isLimit ? "over" : "short"}
                    </span>
                  </div>
                  <p className="text-xs text-stone-500 tabular-nums">
                    Average {formatNutrient(gap.average, meta.unit)} · {meta.isLimit ? "Limit" : "Target"}{" "}
                    {formatNutrient(gap.target, meta.unit)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
