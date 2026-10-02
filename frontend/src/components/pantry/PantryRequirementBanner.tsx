"use client";

import Link from "next/link";
import { MIN_ESSENTIALS, MIN_MAIN_INGREDIENTS, usePantry } from "@/hooks/usePantry";

/** Shown when the pantry is below the minimum needed to generate recipes. Never blocks navigation. */
export function PantryRequirementBanner() {
  const { insufficient, mainIngredients, essentials } = usePantry();
  if (!insufficient) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-amber-900" role="status">
      <p className="font-medium">
        Add at least {MIN_MAIN_INGREDIENTS} main ingredients and {MIN_ESSENTIALS} essentials to generate recipes.
      </p>
      <p className="mt-0.5 text-sm text-amber-800">
        You have {mainIngredients.length} main ingredient{mainIngredients.length === 1 ? "" : "s"} and {essentials.length} essential
        {essentials.length === 1 ? "" : "s"}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/pantry?tab=ingredients" className="inline-flex h-8 items-center rounded-lg bg-amber-600 px-3 text-sm font-medium text-white hover:bg-amber-700">
          Add ingredients
        </Link>
        <Link href="/pantry?tab=essentials" className="inline-flex h-8 items-center rounded-lg border border-amber-300 bg-white px-3 text-sm font-medium text-amber-900 hover:bg-amber-100">
          Manage essentials
        </Link>
      </div>
    </div>
  );
}
