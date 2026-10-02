"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/common/Button";
import { CRAVINGS, CUISINES, MEAL_TYPES } from "@/lib/format";
import type { Craving, MealType } from "@/types/api";

export interface MealFilterState {
  meal: MealType | null;
  cuisine: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving: Craving | "";
}

export const DEFAULT_FILTERS: MealFilterState = {
  meal: null,
  cuisine: "Any",
  lowWork: false,
  nonVeg: false,
  craving: "",
};

interface Props {
  value: MealFilterState;
  onChange: (next: MealFilterState) => void;
  onSubmit: () => void;
  loading: boolean;
  disabledReason?: string | null;
}

export function MealFilters({ value, onChange, onSubmit, loading, disabledReason }: Props) {
  const set = <K extends keyof MealFilterState>(key: K, v: MealFilterState[K]) => onChange({ ...value, [key]: v });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.meal && !disabledReason) onSubmit();
  };

  return (
    <form onSubmit={submit} className="space-y-6">
      <fieldset disabled={loading}>
        <legend className="text-sm font-medium text-stone-700">Meal</legend>
        <div className="mt-2 grid grid-cols-2 gap-2 min-[420px]:grid-cols-3 sm:grid-cols-5" role="radiogroup">
          {MEAL_TYPES.map((m) => {
            const selected = value.meal === m.value;
            return (
              <button
                key={m.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => set("meal", m.value)}
                className={`flex flex-col items-center gap-1 rounded-xl border px-3 py-3 text-sm font-medium transition-colors ${
                  selected
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-600"
                    : "border-stone-200 bg-white text-stone-700 hover:border-stone-300 hover:bg-stone-50"
                }`}
              >
                <span className="text-2xl" aria-hidden="true">
                  {m.emoji}
                </span>
                {m.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset disabled={loading} className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-stone-700">
          Cuisine
          <select
            value={value.cuisine}
            onChange={(e) => set("cuisine", e.target.value)}
            className="mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
          >
            {CUISINES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="block text-sm font-medium text-stone-700">Feel like eating</span>
          <div className="mt-1 flex flex-wrap gap-2">
            {CRAVINGS.map((c) => {
              const selected = value.craving === c.value;
              return (
                <button
                  key={c.value || "none"}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => set("craving", c.value)}
                  className={`rounded-full border px-3 py-1.5 text-sm ${
                    selected ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-stone-300 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5">
          <input
            type="checkbox"
            checked={value.lowWork}
            onChange={(e) => set("lowWork", e.target.checked)}
            className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
          />
          <span className="text-sm">
            <span className="font-medium text-stone-800">Quick / low effort</span>
            <span className="block text-xs text-stone-500">Fewer steps, less time</span>
          </span>
        </label>

        <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-stone-200 bg-white px-3 py-2.5">
            <input
              type="checkbox"
              checked={value.nonVeg}
              onChange={(e) => set("nonVeg", e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-emerald-600"
            />
            <span className="text-sm">
              <span className="font-medium text-stone-800">Include non-vegetarian</span>
              <span className="block text-xs text-stone-500">Use meat, fish or eggs from your pantry</span>
            </span>
          </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" loading={loading} loadingText="Finding the best meal for you..." disabled={!value.meal || !!disabledReason}>
          Find recipes
        </Button>
        {loading && (
          <p className="text-sm text-amber-800">This can take 2–3 minutes. You can leave this page and come back.</p>
        )}
        {!value.meal && !loading && <span className="text-sm text-stone-500">Pick a meal to get started</span>}
        {value.meal && disabledReason && <span className="text-sm text-amber-700">{disabledReason}</span>}
      </div>
    </form>
  );
}
