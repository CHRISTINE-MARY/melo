import { DISH_NUTRIENTS, formatNutrient, num, parseSteps } from "@/lib/format";
import type { DishNutrition, RecipeIngredient } from "@/types/api";

export function RecipeNutrition({ nutrition, label = "Nutrition" }: { nutrition: DishNutrition; label?: string }) {
  return (
    <div>
      <h4 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">{label}</h4>
      <dl className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
        {DISH_NUTRIENTS.map((n) => (
          <div key={n.key} className="rounded-lg bg-stone-50 px-2 py-1.5">
            <dt className="truncate text-[11px] text-stone-500">{n.label}</dt>
            <dd className="text-sm font-semibold tabular-nums text-stone-900">{formatNutrient(nutrition[n.key], n.unit)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function RecipeIngredients({ ingredients }: { ingredients: RecipeIngredient[] }) {
  return (
    <div>
      <h4 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Ingredients</h4>
      <ul className="mt-2 space-y-1 text-sm">
        {ingredients.map((item, i) => (
          <li key={`${item.source}-${item.id}-${i}`} className="flex items-baseline gap-2">
            <span className="w-14 shrink-0 text-right font-medium tabular-nums text-stone-900">{num(item.quantity_g)}g</span>
            <span className="text-stone-700">{item.name}</span>
            {item.source === "essential" && <span className="text-[11px] text-stone-400">essential</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RecipeInstructions({ instructions }: { instructions: string }) {
  const steps = parseSteps(instructions);
  if (steps.length === 0) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold tracking-wide text-stone-500 uppercase">Method</h4>
      <ol className="mt-2 space-y-2 text-sm text-stone-700">
        {steps.map((step, i) => (
          <li key={i} className="flex gap-3">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-[11px] font-semibold text-emerald-800">
              {i + 1}
            </span>
            <span className="leading-relaxed">{step}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
