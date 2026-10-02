"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { Card, EmptyState, PageHeader } from "@/components/common/Card";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { LoadingBlock } from "@/components/common/Spinner";
import { useToast } from "@/components/common/Toast";
import { EssentialsCategory } from "@/components/pantry/EssentialsCategory";
import { IngredientSearch } from "@/components/pantry/IngredientSearch";
import { PantryItemCard } from "@/components/pantry/PantryItemCard";
import { PantryRequirementBanner } from "@/components/pantry/PantryRequirementBanner";
import { useApiData } from "@/hooks/useApiData";
import { usePantry } from "@/hooks/usePantry";
import { getEssentials } from "@/lib/api";
import type { Essential } from "@/types/api";

type Tab = "ingredients" | "essentials";

function MainIngredientsTab() {
  const toast = useToast();
  const { mainIngredients, loading, error, refresh, removeIngredient } = usePantry();
  const [removing, setRemoving] = useState<Set<string>>(new Set());

  async function remove(id: string, name: string) {
    setRemoving((s) => new Set(s).add(id));
    try {
      await removeIngredient(id);
      toast.success(`${name} removed from your pantry`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't remove ingredient.");
    } finally {
      setRemoving((s) => {
        const next = new Set(s);
        next.delete(id);
        return next;
      });
    }
  }

  const sorted = [...mainIngredients].sort((a, b) => (a.ingredient!.name > b.ingredient!.name ? 1 : -1));

  return (
    <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="min-w-0 overflow-hidden p-5">
        <h2 className="mb-3 font-semibold text-stone-900">
          In your pantry <span className="font-normal text-stone-500">({mainIngredients.length})</span>
        </h2>
        {error ? (
          <ErrorMessage error={error} onRetry={refresh} title="Couldn't load your pantry" />
        ) : loading ? (
          <LoadingBlock label="Loading pantry..." />
        ) : sorted.length === 0 ? (
          <EmptyState title="No main ingredients yet" description="Search for the vegetables, proteins and other foods you have right now." />
        ) : (
          <ul className="space-y-2">
            {sorted.map((item) => (
              <PantryItemCard
                key={item.id}
                item={item}
                removing={removing.has(item.ingredient!.id)}
                onRemove={() => remove(item.ingredient!.id, item.ingredient!.name)}
              />
            ))}
          </ul>
        )}
      </Card>
      <Card className="min-w-0 overflow-hidden p-5">
        <IngredientSearch />
      </Card>
    </div>
  );
}

function EssentialsTab() {
  const toast = useToast();
  const { essentials: pantryEssentials, addEssential, removeEssential } = usePantry();
  const { data: catalog, error, loading, reload } = useApiData(() => getEssentials());
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");

  const available = useMemo(() => new Set(pantryEssentials.map((e) => e.essential!.id)), [pantryEssentials]);

  const groups = useMemo(() => {
    const term = filter.trim().toLowerCase();
    const map = new Map<string, Essential[]>();
    for (const e of catalog ?? []) {
      if (term && !e.name.toLowerCase().includes(term)) continue;
      const list = map.get(e.category) ?? [];
      list.push(e);
      map.set(e.category, list);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [catalog, filter]);

  async function toggle(e: Essential, isAvailable: boolean) {
    setPending((s) => new Set(s).add(e.id));
    try {
      if (isAvailable) await removeEssential(e.id);
      else await addEssential(e.id);
      toast.success(isAvailable ? `${e.name} removed` : `${e.name} added`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Couldn't update essentials.");
    } finally {
      setPending((s) => {
        const next = new Set(s);
        next.delete(e.id);
        return next;
      });
    }
  }

  return (
    <Card className="p-5">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold text-stone-900">
            Essentials <span className="font-normal text-stone-500">({pantryEssentials.length} in pantry)</span>
          </h2>
          <p className="text-sm text-stone-500">Spices, oils, grains and staples. Tap to add or remove.</p>
        </div>
        <input
          type="search"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter essentials"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none sm:w-64"
        />
      </div>
      {error ? (
        <ErrorMessage error={error} onRetry={reload} title="Couldn't load essentials" />
      ) : loading ? (
        <LoadingBlock label="Loading essentials..." />
      ) : groups.length === 0 ? (
        <EmptyState title={filter ? `No essentials match “${filter}”` : "No essentials available"} />
      ) : (
        <div className="space-y-6">
          {groups.map(([category, list]) => (
            <EssentialsCategory key={category} category={category} essentials={list} available={available} pending={pending} onToggle={toggle} />
          ))}
        </div>
      )}
    </Card>
  );
}

function PantryContent() {
  const params = useSearchParams();
  const router = useRouter();
  const tab: Tab = params.get("tab") === "essentials" ? "essentials" : "ingredients";
  const { mainIngredients, essentials } = usePantry();

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "ingredients", label: "Main Ingredients", count: mainIngredients.length },
    { id: "essentials", label: "Essentials", count: essentials.length },
  ];

  return (
    <div>
      <PageHeader title="Pantry" subtitle="What you have right now. Recipes only use what's available here." />
      <div className="mb-6">
        <PantryRequirementBanner />
      </div>
      <div role="tablist" className="mb-6 flex w-full rounded-xl bg-stone-200/70 p-1 sm:inline-flex sm:w-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            onClick={() => router.replace(`/pantry?tab=${t.id}`, { scroll: false })}
            className={`min-w-0 flex-1 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${
              tab === t.id ? "bg-white text-stone-900 shadow-sm" : "text-stone-600 hover:text-stone-900"
            }`}
          >
            {t.label} <span className="ml-1 text-xs text-stone-500 tabular-nums">{t.count}</span>
          </button>
        ))}
      </div>
      {tab === "ingredients" ? <MainIngredientsTab /> : <EssentialsTab />}
    </div>
  );
}

export default function PantryPage() {
  return (
    <Suspense fallback={<LoadingBlock label="Loading pantry..." />}>
      <PantryContent />
    </Suspense>
  );
}
