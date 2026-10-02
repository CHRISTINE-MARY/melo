"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthRedirect } from "@/components/layout/AuthRedirect";
import { NutritionProvider } from "@/hooks/useNutrition";
import { PantryProvider } from "@/hooks/usePantry";
import { RecipeSessionProvider } from "@/hooks/useRecipeSession";

/** Authenticated area: requires a session and a completed profile. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthRedirect allow={["ready"]}>
      <NutritionProvider>
        <PantryProvider>
          <RecipeSessionProvider>
            <AppShell>{children}</AppShell>
          </RecipeSessionProvider>
        </PantryProvider>
      </NutritionProvider>
    </AuthRedirect>
  );
}
