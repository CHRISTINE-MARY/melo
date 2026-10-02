"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { useToast } from "@/components/common/Toast";
import { DEFAULT_FILTERS, type MealFilterState } from "@/components/recipes/MealFilters";
import { ApiError, changeRecipe, generateRecipes } from "@/lib/api";
import type { Dish, DishSlot, GenerateRecipesResponse, RecipeFilters } from "@/types/api";

function toRequest(f: MealFilterState): RecipeFilters {
  return {
    meal: f.meal!,
    cuisine: f.cuisine && f.cuisine !== "Any" ? f.cuisine : undefined,
    lowWork: f.lowWork,
    nonVeg: f.nonVeg,
    craving: f.craving || undefined,
  };
}

function generationError(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 0 || err.status === 401) return err.message;
    if (err.status >= 500) return "We couldn't generate recipes right now. Try again.";
    return err.message;
  }
  return "We couldn't generate recipes right now. Try again.";
}

interface RecipeSessionValue {
  filters: MealFilterState;
  setFilters: (next: MealFilterState) => void;
  request: RecipeFilters | null;
  result: GenerateRecipesResponse | null;
  generating: boolean;
  error: string | null;
  changing: DishSlot | null;
  generate: () => Promise<boolean>;
  startOver: () => void;
  changeDish: (dish: Dish) => Promise<boolean>;
}

const RecipeSessionContext = createContext<RecipeSessionValue | null>(null);

/**
 * Lives above the page routes, so a generation started on Home keeps running
 * when the user opens Pantry, Nutrition, or Saved.
 */
export function RecipeSessionProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [filters, setFilters] = useState<MealFilterState>(DEFAULT_FILTERS);
  const [request, setRequest] = useState<RecipeFilters | null>(null);
  const [result, setResult] = useState<GenerateRecipesResponse | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changing, setChanging] = useState<DishSlot | null>(null);
  const runId = useRef(0);

  const generate = useCallback(async () => {
    if (!filters.meal) return false;
    const id = ++runId.current;
    const req = toRequest(filters);
    setGenerating(true);
    setError(null);
    try {
      const res = await generateRecipes(req);
      if (runId.current !== id) return false;
      setRequest(req);
      setResult(res);
      return true;
    } catch (err) {
      if (runId.current !== id) return false;
      setError(generationError(err));
      return false;
    } finally {
      if (runId.current === id) setGenerating(false);
    }
  }, [filters]);

  const startOver = useCallback(() => {
    runId.current += 1;
    setResult(null);
    setRequest(null);
    setGenerating(false);
    setError(null);
    setChanging(null);
  }, []);

  const changeDish = useCallback(
    async (dish: Dish) => {
      if (!request || !result) return false;
      setChanging(dish.slot);
      try {
        const res = await changeRecipe({
          ...request,
          changedSlot: dish.slot,
          changedRecipe: { name: dish.name, slot: dish.slot },
          currentRecipes: result.dishes.map((d) => ({ slot: d.slot, name: d.name })),
        });
        const replacement = res.dishes.find((d) => d.slot === dish.slot);
        if (!replacement) throw new Error("We couldn't find a replacement recipe. Try again.");
        setResult((current) =>
          current
            ? { ...current, dishes: current.dishes.map((d) => (d.slot === dish.slot ? replacement : d)) }
            : current,
        );
        return true;
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Couldn't change this recipe.");
        return false;
      } finally {
        setChanging(null);
      }
    },
    [request, result, toast],
  );

  const value = useMemo(
    () => ({
      filters,
      setFilters,
      request,
      result,
      generating,
      error,
      changing,
      generate,
      startOver,
      changeDish,
    }),
    [filters, request, result, generating, error, changing, generate, startOver, changeDish],
  );

  return <RecipeSessionContext.Provider value={value}>{children}</RecipeSessionContext.Provider>;
}

export function useRecipeSession(): RecipeSessionValue {
  const ctx = useContext(RecipeSessionContext);
  if (!ctx) throw new Error("useRecipeSession must be used inside RecipeSessionProvider");
  return ctx;
}
