"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { useToast } from "@/components/common/Toast";
import { useNutrition } from "@/hooks/useNutrition";
import { markRecipeHad } from "@/lib/api";
import type { DishNutrition, SavedRecipe } from "@/types/api";
import { RecipeCard } from "./RecipeCard";

function savedNutrition(r: SavedRecipe): DishNutrition | null {
  if (r.calories == null) return null;
  return {
    calories: Number(r.calories),
    protein_g: Number(r.protein_g ?? 0),
    carbs_g: Number(r.carbs_g ?? 0),
    fat_g: Number(r.fat_g ?? 0),
    fiber_g: Number(r.fiber_g ?? 0),
    added_sugar_g: Number(r.added_sugar_g ?? 0),
    sodium_mg: Number(r.sodium_mg ?? 0),
  };
}

export function SavedRecipeCard({ recipe, slotLabel }: { recipe: SavedRecipe; slotLabel: string }) {
  const toast = useToast();
  const { refreshToday } = useNutrition();
  const [pending, setPending] = useState(false);
  const [added, setAdded] = useState(recipe.hadthis === true);

  async function markHad() {
    setPending(true);
    try {
      const result = await markRecipeHad(recipe.id);
      setAdded(result.hadthis);
      toast.success(
        result.hadthis
          ? `Added “${recipe.name}” to today's nutrition`
          : `Removed “${recipe.name}” from today's nutrition`,
      );
      // Re-read from the backend rather than adding numbers locally.
      void refreshToday();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update your nutrition.");
    } finally {
      setPending(false);
    }
  }

  return (
    <RecipeCard
      slotLabel={slotLabel}
      name={recipe.name}
      cuisine={recipe.cuisine}
      minutes={recipe.estimated_minutes}
      nutrition={savedNutrition(recipe)}
      ingredients={recipe.ingredients ?? []}
      instructions={recipe.instructions ?? ""}
      defaultExpanded={false}
      actions={
        <Button
          size="sm"
          variant={added ? "success" : "primary"}
          onClick={markHad}
          loading={pending}
          loadingText="Updating..."
        >
          {added ? "Undo had this" : "I had this"}
        </Button>
      }
    />
  );
}
