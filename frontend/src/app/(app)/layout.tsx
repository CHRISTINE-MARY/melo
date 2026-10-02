"use client";

import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { AuthRedirect } from "@/components/layout/AuthRedirect";
import { NutritionProvider } from "@/hooks/useNutrition";
import { PantryProvider } from "@/hooks/usePantry";

/** Authenticated area: requires a session and a completed profile. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <AuthRedirect allow={["ready"]}>
      <NutritionProvider>
        <PantryProvider>
          <AppShell>{children}</AppShell>
        </PantryProvider>
      </NutritionProvider>
    </AuthRedirect>
  );
}
