"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Card, SectionHeader } from "@/components/common/Card";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Spinner } from "@/components/common/Spinner";
import { NutritionSummary } from "@/components/nutrition/NutritionSummary";
import { PantryRequirementBanner } from "@/components/pantry/PantryRequirementBanner";
import { DEFAULT_FILTERS, MealFilters, type MealFilterState } from "@/components/recipes/MealFilters";
import { MealResult } from "@/components/recipes/MealResult";
import { useAuth } from "@/hooks/useAuth";
import { usePantry } from "@/hooks/usePantry";
import { ApiError, generateRecipes } from "@/lib/api";
import { greeting } from "@/lib/format";
import type { GenerateRecipesResponse, RecipeFilters } from "@/types/api";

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
    return err.message; // 400s: insufficient pantry, no non-veg ingredient, etc.
  }
  return "We couldn't generate recipes right now. Try again.";
}

function PantrySummary() {
  const { mainIngredients, essentials, loading, error, refresh } = usePantry();
  return (
    <Card className="flex h-full flex-col p-5">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold text-stone-900">My Pantry</h2>
        {loading && <Spinner className="h-4 w-4 text-stone-400" />}
      </div>
      {error ? (
        <div className="mt-3">
          <ErrorMessage error={error} compact onRetry={refresh} />
        </div>
      ) : (
        <>
          <dl className="mt-3 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-emerald-50 px-3 py-2">
              <dt className="text-xs text-emerald-800">Main ingredients</dt>
              <dd className="text-2xl font-semibold tabular-nums text-emerald-950">{loading ? "–" : mainIngredients.length}</dd>
            </div>
            <div className="rounded-xl bg-amber-50 px-3 py-2">
              <dt className="text-xs text-amber-800">Essentials</dt>
              <dd className="text-2xl font-semibold tabular-nums text-amber-950">{loading ? "–" : essentials.length}</dd>
            </div>
          </dl>
          {mainIngredients.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {mainIngredients.slice(0, 8).map((i) => (
                <li key={i.id} className="rounded-full bg-stone-100 px-2.5 py-1 text-xs text-stone-700">
                  {i.ingredient?.name}
                </li>
              ))}
              {mainIngredients.length > 8 && <li className="px-1 py-1 text-xs text-stone-500">+{mainIngredients.length - 8} more</li>}
            </ul>
          )}
        </>
      )}
      <div className="mt-auto pt-4">
        <Link href="/pantry" className="inline-flex h-9 items-center rounded-lg border border-stone-300 px-3 text-sm font-medium text-stone-800 hover:bg-stone-50">
          Manage Pantry
        </Link>
      </div>
    </Card>
  );
}

export default function HomePage() {
  const { customer } = useAuth();
  const { insufficient } = usePantry();
  const [filters, setFilters] = useState<MealFilterState>(DEFAULT_FILTERS);
  const [request, setRequest] = useState<RecipeFilters | null>(null);
  const [result, setResult] = useState<GenerateRecipesResponse | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);

  async function generate() {
    if (!filters.meal) return;
    const req = toRequest(filters);
    setGenerating(true);
    setError(null);
    try {
      const res = await generateRecipes(req);
      setRequest(req);
      setResult(res);
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      setError(generationError(err));
    } finally {
      setGenerating(false);
    }
  }

  function startOver() {
    setResult(null);
    setRequest(null);
  }

  const firstName = customer?.name?.split(" ")[0];

  return (
    <div className="space-y-8">
      <div className="relative">
        <div
          className="pointer-events-none absolute -top-8 -left-6 h-28 w-48 rounded-full bg-[radial-gradient(circle,rgba(16,185,129,0.32),transparent_70%)] blur-2xl"
          aria-hidden="true"
        />
        <h1 className="relative text-2xl font-semibold tracking-tight text-stone-900 sm:text-3xl">
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className="mt-1 text-stone-500">Here&apos;s where your day stands.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <Card className="p-5">
          <SectionHeader
            title="Today's nutrition"
            action={
              <Link href="/nutrition" className="text-sm font-medium text-emerald-700 hover:underline">
                See details
              </Link>
            }
          />
          <NutritionSummary compact />
        </Card>
        <PantrySummary />
      </div>

      <section ref={sectionRef} className="scroll-mt-20">
        {result && request ? (
          <MealResult filters={request} result={result} onResultChange={setResult} onStartOver={startOver} />
        ) : (
          <Card className="p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-stone-900">What are you eating?</h2>
            <p className="mt-1 text-sm text-stone-500">We&apos;ll suggest recipes using only what&apos;s in your pantry, balanced for your day.</p>
            <div className="mt-5 space-y-4">
              <PantryRequirementBanner />
              <MealFilters
                value={filters}
                onChange={setFilters}
                onSubmit={generate}
                loading={generating}
                disabledReason={insufficient ? "Add more to your pantry first" : null}
              />
              {error && <ErrorMessage error={error} title="Couldn't find recipes" onRetry={generate} />}
            </div>
          </Card>
        )}
      </section>
    </div>
  );
}
