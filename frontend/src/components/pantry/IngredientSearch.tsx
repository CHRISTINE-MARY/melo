"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/common/Button";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Spinner } from "@/components/common/Spinner";
import { useToast } from "@/components/common/Toast";
import { usePantry } from "@/hooks/usePantry";
import { getIngredients } from "@/lib/api";
import { num } from "@/lib/format";
import type { Ingredient } from "@/types/api";

/** Searches the master ingredient table and adds results to the pantry. */
export function IngredientSearch() {
  const toast = useToast();
  const { mainIngredients, addIngredient } = usePantry();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Ingredient[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  const inPantry = new Set(mainIngredients.map((i) => i.ingredient?.id));

  useEffect(() => {
    const term = query.trim();
    let cancelled = false;
    const timer = setTimeout(
      async () => {
        setLoading(true);
        setError(null);
        try {
          const list = await getIngredients(term || undefined);
          if (!cancelled) setResults(list);
        } catch (err) {
          if (!cancelled) setError(err instanceof Error ? err : new Error(String(err)));
        } finally {
          if (!cancelled) setLoading(false);
        }
      },
      term ? 300 : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, attempt]);

  async function add(ingredient: Ingredient) {
    setAdding(ingredient.id);
    try {
      await addIngredient(ingredient.id);
      toast.success(`${ingredient.name} added to your pantry`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't add ingredient.");
    } finally {
      setAdding(null);
    }
  }

  return (
    <div className="min-w-0">
      <label htmlFor="ingredient-search" className="text-sm font-medium text-stone-700">
        Add ingredients you have
      </label>
      <div className="relative mt-1 min-w-0">
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
          <circle cx="9" cy="9" r="6" />
          <path d="m14 14 4 4" strokeLinecap="round" />
        </svg>
        <input
          id="ingredient-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search e.g. chicken, paneer, spinach"
          className="block w-full rounded-lg border border-stone-300 bg-white py-2.5 pr-10 pl-9 text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
        />
        {loading && <Spinner className="absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-stone-400" />}
      </div>

      <div className="mt-3">
        {error ? (
          <ErrorMessage error={error} compact onRetry={() => setAttempt((a) => a + 1)} />
        ) : !loading && results.length === 0 ? (
          <p className="py-4 text-center text-sm text-stone-500">{query ? `No ingredients match “${query}”.` : "No ingredients found."}</p>
        ) : (
          <ul className="max-h-96 min-w-0 divide-y divide-stone-100 overflow-x-hidden overflow-y-auto rounded-xl border border-stone-200 bg-white">
            {results.map((ing) => {
              const owned = inPantry.has(ing.id);
              return (
                <li key={ing.id} className="flex min-w-0 flex-col gap-2 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-medium break-words text-stone-900">{ing.name}</p>
                    <p className="mt-0.5 text-xs break-words text-stone-500">{ing.category}</p>
                    {ing.calories != null && (
                      <p className="mt-1 text-xs leading-5 break-words text-stone-500">
                        per 100g: {num(ing.calories)} kcal · {num(ing.protein_g, 1)}g protein · {num(ing.fiber_g, 1)}g fiber
                      </p>
                    )}
                  </div>
                  {owned ? (
                    <span className="text-sm font-medium text-emerald-700">In pantry</span>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      className="self-start"
                      onClick={() => add(ing)}
                      loading={adding === ing.id}
                      loadingText="Adding..."
                      disabled={adding !== null && adding !== ing.id}
                    >
                      + Add
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
