"use client";

import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/common/Card";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingBlock } from "@/components/common/Spinner";
import { SavedRecipeCard } from "@/components/recipes/SavedRecipeCard";
import { useApiData } from "@/hooks/useApiData";
import { getSavedRecipes } from "@/lib/api";
import { MEAL_TYPES, SAVED_GROUPS } from "@/lib/format";

export default function SavedPage() {
  const { data, error, loading, reload } = useApiData(getSavedRecipes);
  const bySlot = new Map((data ?? []).map((r) => [r.slot, r]));

  return (
    <div>
      <PageHeader
        title="Saved recipes"
        subtitle="One saved recipe per slot. Tap “I had this” on whatever you actually ate. Each recipe is logged on its own."
      />

      {error ? (
        <ErrorMessage error={error} onRetry={reload} title="Couldn't load saved recipes" />
      ) : loading && !data ? (
        <LoadingBlock label="Loading saved recipes..." />
      ) : bySlot.size === 0 ? (
        <EmptyState
          title="No saved recipes yet"
          description="Generate a meal on Home and tap Save on the recipes you like."
          action={
            <Link href="/home" className="inline-flex h-10 items-center rounded-lg bg-emerald-600 px-4 text-sm font-medium text-white hover:bg-emerald-700">
              Find recipes
            </Link>
          }
        />
      ) : (
        <div className="space-y-10">
          {SAVED_GROUPS.map((group) => {
            const slots = group.slots.filter((s) => bySlot.has(s.slot));
            const emoji = MEAL_TYPES.find((m) => m.value === group.meal)?.emoji;
            return (
              <section key={group.meal}>
                <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold text-stone-900">
                  <span aria-hidden="true">{emoji}</span>
                  {group.label}
                </h2>
                {slots.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-stone-300 px-4 py-4 text-sm text-stone-500">
                    Nothing saved for {group.label.toLowerCase()} yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {slots.map((s) => (
                      <SavedRecipeCard
                        key={bySlot.get(s.slot)!.id}
                        recipe={bySlot.get(s.slot)!}
                        slotLabel={group.slots.length > 1 ? s.label : group.label}
                      />
                    ))}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
