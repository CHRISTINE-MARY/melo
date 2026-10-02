import type { ReactNode } from "react";
import { Badge, Card } from "@/components/common/Card";
import { Spinner } from "@/components/common/Spinner";
import type { DishNutrition, RecipeIngredient } from "@/types/api";
import { RecipeIngredients, RecipeInstructions, RecipeNutrition } from "./RecipeParts";

export interface RecipeCardProps {
  slotLabel?: string;
  name: string;
  cuisine?: string | null;
  minutes?: number | null;
  nutrition?: DishNutrition | null;
  ingredients: RecipeIngredient[];
  instructions: string;
  badges?: ReactNode;
  actions?: ReactNode;
  /** Shows an overlay on just this card (e.g. while changing the recipe). */
  busyLabel?: string | null;
  defaultExpanded?: boolean;
}

export function RecipeCard({
  slotLabel,
  name,
  cuisine,
  minutes,
  nutrition,
  ingredients,
  instructions,
  badges,
  actions,
  busyLabel,
  defaultExpanded = true,
}: RecipeCardProps) {
  return (
    <Card className="relative overflow-hidden">
      <div className="flex flex-col items-stretch justify-between gap-3 border-b border-stone-100 px-4 py-4 sm:flex-row sm:items-start sm:px-5">
        <div className="min-w-0">
          {slotLabel && <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase">{slotLabel}</p>}
          <h3 className="mt-0.5 text-lg font-semibold text-stone-900">{name}</h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-stone-500">
            {cuisine && <Badge>{cuisine}</Badge>}
            {minutes ? (
              <Badge tone="sky">
                <svg viewBox="0 0 20 20" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                  <circle cx="10" cy="10" r="7.5" />
                  <path d="M10 6v4l2.5 2" strokeLinecap="round" />
                </svg>
                {minutes} min
              </Badge>
            ) : null}
            {badges}
          </div>
        </div>
        {actions && <div className="flex flex-wrap gap-2 sm:shrink-0 [&>*]:flex-1 sm:[&>*]:flex-none">{actions}</div>}
      </div>

      <details open={defaultExpanded} className="group">
        <summary className="cursor-pointer list-none px-4 py-2 text-sm font-medium text-stone-500 hover:text-stone-800 sm:px-5 [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show recipe details</span>
          <span className="hidden group-open:inline">Hide details</span>
        </summary>
        <div className="space-y-5 px-4 pb-5 sm:px-5">
          {nutrition && <RecipeNutrition nutrition={nutrition} />}
          <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
            <RecipeIngredients ingredients={ingredients} />
            <RecipeInstructions instructions={instructions} />
          </div>
        </div>
      </details>

      {busyLabel && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-[1px]" role="status">
          <span className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-medium text-stone-700 shadow">
            <Spinner className="h-4 w-4 text-emerald-600" />
            {busyLabel}
          </span>
        </div>
      )}
    </Card>
  );
}
