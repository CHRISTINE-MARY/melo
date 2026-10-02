"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/common/Button";
import { Badge, Card } from "@/components/common/Card";
import { useToast } from "@/components/common/Toast";
import { changeRecipe } from "@/lib/api";
import { MEAL_TYPES, SLOT_LABELS, isFullMeal, nutrientMeta, sumDishNutrition } from "@/lib/format";
import type { Dish, DishSlot, GenerateRecipesResponse, RecipeFilters } from "@/types/api";
import { RecipeCard } from "./RecipeCard";
import { RecipeNutrition } from "./RecipeParts";
import { SaveRecipeButton } from "./SaveRecipeButton";

const SHOW_DEBUG = process.env.NEXT_PUBLIC_SHOW_DEBUG === "true";
const SLOT_ORDER: DishSlot[] = ["main", "side_1", "side_2", "snack", "dessert"];

interface Props {
  filters: RecipeFilters;
  result: GenerateRecipesResponse;
  onResultChange: (next: GenerateRecipesResponse) => void;
  onStartOver: () => void;
}

export function MealResult({ filters, result, onResultChange, onStartOver }: Props) {
  const toast = useToast();
  const [changing, setChanging] = useState<DishSlot | null>(null);
  const [savedSlots, setSavedSlots] = useState<Set<DishSlot>>(new Set());

  const dishes = [...result.dishes].sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  const mealLabel = MEAL_TYPES.find((m) => m.value === result.meal)?.label ?? result.meal;
  const fullMeal = isFullMeal(result.meal);
  const priority = (result.nutritionContext?.priority ?? []).slice(0, 2).map((k) => nutrientMeta(k).label.toLowerCase());
  const featured = result.top10.slice(0, 3).map((i) => i.name);

  async function change(dish: Dish) {
    setChanging(dish.slot);
    try {
      const res = await changeRecipe({
        ...filters,
        changedSlot: dish.slot,
        changedRecipe: { name: dish.name, slot: dish.slot },
        currentRecipes: result.dishes.map((d) => ({ slot: d.slot, name: d.name })),
      });
      const replacement = res.dishes.find((d) => d.slot === dish.slot);
      if (!replacement) throw new Error("We couldn't find a replacement recipe. Try again.");
      // Only swap the changed slot; the other cards stay exactly as they were.
      onResultChange({
        ...result,
        dishes: result.dishes.map((d) => (d.slot === dish.slot ? replacement : d)),
      });
      setSavedSlots((s) => {
        const next = new Set(s);
        next.delete(dish.slot);
        return next;
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't change this recipe.");
    } finally {
      setChanging(null);
    }
  }

  const total = sumDishNutrition(dishes.map((d) => d.nutrition));
  const hasTotals = fullMeal && dishes.some((d) => d.nutrition);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Your {mealLabel.toLowerCase()}</h2>
          <div className="mt-1 flex flex-wrap gap-2">
            {filters.cuisine && <Badge>{filters.cuisine}</Badge>}
            {filters.lowWork && <Badge tone="sky">Quick</Badge>}
            {filters.nonVeg && <Badge tone="amber">Non-veg</Badge>}
            {filters.craving && <Badge tone="emerald">{filters.craving.replace("something_", "Something ")}</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          {savedSlots.size > 0 && (
            <Link href="/saved" className="inline-flex h-10 items-center rounded-lg px-4 text-sm font-medium text-emerald-700 hover:bg-emerald-50">
              View saved
            </Link>
          )}
          <Button variant="secondary" onClick={onStartOver} disabled={changing !== null}>
            New search
          </Button>
        </div>
      </div>

      {(priority.length > 0 || featured.length > 0) && (
        <Card className="border-emerald-100 bg-emerald-50/50 px-5 py-4 text-sm text-stone-700">
          <p className="font-medium text-stone-900">Why these recipes</p>
          <ul className="mt-1 list-inside list-disc space-y-0.5">
            {featured.length > 0 && <li>Built around what you have and haven&apos;t eaten lately: {featured.join(", ")}.</li>}
            {priority.length > 0 && <li>Leaning towards more {priority.join(" and ")} based on what you&apos;ve eaten today.</li>}
            <li>Only uses ingredients currently in your pantry.</li>
          </ul>
        </Card>
      )}

      {hasTotals && (
        <Card className="px-5 py-4">
          <RecipeNutrition nutrition={total} label="Whole meal" />
        </Card>
      )}

      <div className="space-y-4">
        {dishes.map((dish) => (
          <RecipeCard
            key={`${dish.slot}-${dish.name}`}
            slotLabel={fullMeal ? SLOT_LABELS[dish.slot] : undefined}
            name={dish.name}
            cuisine={dish.cuisine}
            minutes={dish.estimated_minutes}
            nutrition={dish.nutrition}
            ingredients={dish.ingredients}
            instructions={dish.instructions}
            busyLabel={changing === dish.slot ? "Changing recipe..." : null}
            badges={
              <>
                {dish.matches_craving && <Badge tone="emerald">Matches craving</Badge>}
                {dish.contains_non_veg && <Badge tone="amber">Non-veg</Badge>}
              </>
            }
            actions={
              <>
                <Button variant="secondary" size="sm" onClick={() => change(dish)} disabled={changing !== null}>
                  Change recipe
                </Button>
                <SaveRecipeButton
                  meal={result.meal}
                  dish={dish}
                  saved={savedSlots.has(dish.slot)}
                  disabled={changing === dish.slot}
                  onSaved={() => setSavedSlots((s) => new Set(s).add(dish.slot))}
                />
              </>
            }
          />
        ))}
      </div>

      {SHOW_DEBUG && result.top10.length > 0 && (
        <details className="rounded-xl border border-dashed border-stone-300 bg-white px-4 py-3 text-sm">
          <summary className="cursor-pointer font-medium text-stone-600">Debug: top ranked ingredients</summary>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[480px] text-left text-xs">
              <thead className="text-stone-500">
                <tr>
                  <th className="py-1">Ingredient</th>
                  <th>Score</th>
                  <th>Novelty</th>
                  <th>Nutrition</th>
                  <th>Meal</th>
                  <th>Last used</th>
                </tr>
              </thead>
              <tbody className="tabular-nums text-stone-700">
                {result.top10.map((i) => (
                  <tr key={i.id} className="border-t border-stone-100">
                    <td className="py-1">{i.name}</td>
                    <td>{i.score.toFixed(2)}</td>
                    <td>{i.noveltyScore.toFixed(2)}</td>
                    <td>{i.nutritionScore.toFixed(2)}</td>
                    <td>{i.mealScore.toFixed(2)}</td>
                    <td>{i.lastUsedAt ? new Date(i.lastUsedAt).toLocaleDateString() : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
