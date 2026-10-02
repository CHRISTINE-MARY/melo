"use client";

import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingBlock } from "@/components/common/Spinner";
import { useNutrition } from "@/hooks/useNutrition";
import { NUTRIENTS } from "@/lib/format";
import { NutrientProgress } from "./NutrientProgress";

/** Today's intake vs targets, driven entirely by GET /api/nutrition/today. */
export function NutritionSummary({ compact = false }: { compact?: boolean }) {
  const { today, loading, error, refreshToday } = useNutrition();

  if (error && !today) return <ErrorMessage error={error} onRetry={refreshToday} title="Couldn't load today's nutrition" />;
  if (!today) return <LoadingBlock label="Loading your nutrition..." />;

  return (
    <div className={loading ? "opacity-70 transition-opacity" : ""} aria-busy={loading}>
      {!today.tracked && (
        <p className="mb-3 text-sm text-stone-500">Nothing logged yet today. Mark a saved recipe as eaten or add food you ate.</p>
      )}
      <div className={`grid gap-3 ${compact ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
        {NUTRIENTS.map((n) => (
          <NutrientProgress
            key={n.key}
            label={n.label}
            unit={n.unit}
            isLimit={n.isLimit}
            consumed={today.intake[n.key]}
            target={today.target[n.key]}
            remaining={today.remaining[n.key]}
            exceeded={today.exceeded[n.key]}
            highlight={!compact && today.focus.slice(0, 2).includes(n.key)}
          />
        ))}
      </div>
    </div>
  );
}
