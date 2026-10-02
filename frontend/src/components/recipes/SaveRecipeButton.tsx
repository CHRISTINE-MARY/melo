"use client";

import { useState } from "react";
import { Button } from "@/components/common/Button";
import { useToast } from "@/components/common/Toast";
import { saveRecipe } from "@/lib/api";
import type { Dish, MealType } from "@/types/api";

/** Generating never saves; only this button writes to saved recipes (the backend picks the slot). */
export function SaveRecipeButton({
  meal,
  dish,
  saved,
  onSaved,
  disabled,
}: {
  meal: MealType;
  dish: Dish;
  saved: boolean;
  onSaved: () => void;
  disabled?: boolean;
}) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      await saveRecipe({
        meal,
        dish: {
          slot: dish.slot,
          name: dish.name,
          cuisine: dish.cuisine,
          estimated_minutes: dish.estimated_minutes,
          ingredients: dish.ingredients,
          instructions: dish.instructions,
        },
      });
      onSaved();
      toast.success(`Saved “${dish.name}”`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't save this recipe.");
    } finally {
      setSaving(false);
    }
  }

  if (saved) {
    return (
      <Button variant="success" size="sm" disabled>
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
          <path d="M16.7 5.3a1 1 0 0 1 0 1.4l-8 8a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L8 12.6l7.3-7.3a1 1 0 0 1 1.4 0Z" />
        </svg>
        Saved
      </Button>
    );
  }
  return (
    <Button size="sm" onClick={save} loading={saving} loadingText="Saving..." disabled={disabled}>
      Save
    </Button>
  );
}
