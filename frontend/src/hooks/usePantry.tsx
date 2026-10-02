"use client";

import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { useApiData } from "./useApiData";
import * as api from "@/lib/api";
import type { PantryItem } from "@/types/api";

export const MIN_MAIN_INGREDIENTS = 2;
export const MIN_ESSENTIALS = 2;

interface PantryContextValue {
  items: PantryItem[];
  mainIngredients: PantryItem[];
  essentials: PantryItem[];
  loading: boolean;
  error: Error | null;
  /** True when the pantry doesn't meet the minimum needed for recipe generation. */
  insufficient: boolean;
  refresh: () => Promise<void>;
  addIngredient: (ingredientId: string) => Promise<void>;
  removeIngredient: (ingredientId: string) => Promise<void>;
  addEssential: (essentialId: string) => Promise<void>;
  removeEssential: (essentialId: string) => Promise<void>;
}

const PantryContext = createContext<PantryContextValue | null>(null);

export function PantryProvider({ children }: { children: ReactNode }) {
  const { data, loading, error, reload: refresh, refetch } = useApiData(api.getPantry);
  const items = useMemo(() => (data?.items ?? []).filter((i) => i.is_available), [data]);

  // Mutations hit the API, then re-read the pantry so we mirror the database.
  const mutate = useCallback(
    (fn: (id: string) => Promise<unknown>) => async (id: string) => {
      await fn(id);
      await refetch();
    },
    [refetch],
  );

  const value = useMemo<PantryContextValue>(() => {
    const mainIngredients = items.filter((i) => i.ingredient);
    const essentials = items.filter((i) => i.essential);
    return {
      items,
      mainIngredients,
      essentials,
      loading,
      error,
      insufficient:
        !loading && !error && (mainIngredients.length < MIN_MAIN_INGREDIENTS || essentials.length < MIN_ESSENTIALS),
      refresh,
      addIngredient: mutate(api.addIngredient),
      removeIngredient: mutate(api.removeIngredient),
      addEssential: mutate(api.addEssential),
      removeEssential: mutate(api.removeEssential),
    };
  }, [items, loading, error, refresh, mutate]);

  return <PantryContext.Provider value={value}>{children}</PantryContext.Provider>;
}

export function usePantry(): PantryContextValue {
  const ctx = useContext(PantryContext);
  if (!ctx) throw new Error("usePantry must be used inside PantryProvider");
  return ctx;
}
