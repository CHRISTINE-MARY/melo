"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useApiData } from "./useApiData";
import { getTodayNutrition } from "@/lib/api";
import type { TodayNutrition } from "@/types/api";

interface NutritionContextValue {
  today: TodayNutrition | null;
  loading: boolean;
  error: Error | null;
  /** Always re-read from the backend — never patch numbers locally. */
  refreshToday: () => Promise<void>;
}

const NutritionContext = createContext<NutritionContextValue | null>(null);

export function NutritionProvider({ children }: { children: ReactNode }) {
  const { data: today, loading, error, reload: refreshToday } = useApiData(getTodayNutrition);

  const value = useMemo(() => ({ today, loading, error, refreshToday }), [today, loading, error, refreshToday]);
  return <NutritionContext.Provider value={value}>{children}</NutritionContext.Provider>;
}

export function useNutrition(): NutritionContextValue {
  const ctx = useContext(NutritionContext);
  if (!ctx) throw new Error("useNutrition must be used inside NutritionProvider");
  return ctx;
}
