"use client";

import { Spinner } from "@/components/common/Spinner";
import type { Essential } from "@/types/api";

/** A category of essentials rendered as toggle chips: tap to add/remove from the pantry. */
export function EssentialsCategory({
  category,
  essentials,
  available,
  pending,
  onToggle,
}: {
  category: string;
  essentials: Essential[];
  available: Set<string>;
  pending: Set<string>;
  onToggle: (essential: Essential, isAvailable: boolean) => void;
}) {
  const count = essentials.filter((e) => available.has(e.id)).length;
  return (
    <section>
      <h3 className="mb-2 flex items-baseline gap-2 text-sm font-semibold text-stone-800">
        {category}
        <span className="text-xs font-normal text-stone-500">
          {count}/{essentials.length} in pantry
        </span>
      </h3>
      <div className="flex flex-wrap gap-2">
        {essentials.map((e) => {
          const on = available.has(e.id);
          const busy = pending.has(e.id);
          return (
            <button
              key={e.id}
              type="button"
              aria-pressed={on}
              disabled={busy}
              onClick={() => onToggle(e, on)}
              title={on ? `Remove ${e.name}` : `Add ${e.name}`}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm transition-colors disabled:cursor-wait ${
                on
                  ? "border-emerald-600 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                  : "border-stone-300 bg-white text-stone-600 hover:border-stone-400 hover:bg-stone-50"
              }`}
            >
              {busy ? <Spinner className="h-3.5 w-3.5" /> : <span aria-hidden="true">{on ? "✓" : "+"}</span>}
              {e.name}
            </button>
          );
        })}
      </div>
    </section>
  );
}
