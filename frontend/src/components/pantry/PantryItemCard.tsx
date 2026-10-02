"use client";

import { Spinner } from "@/components/common/Spinner";
import { timeAgo } from "@/lib/format";
import type { PantryItem } from "@/types/api";

/** One available pantry item, with a remove action (soft delete on the backend). */
export function PantryItemCard({ item, onRemove, removing }: { item: PantryItem; onRemove: () => void; removing: boolean }) {
  const thing = item.ingredient ?? item.essential;
  if (!thing) return null;
  return (
    <li className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-4 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-stone-900">{thing.name}</p>
        <p className="truncate text-xs text-stone-500">
          {thing.category} · {timeAgo(item.last_used_at)}
          {item.usage_count > 0 && ` · used ${item.usage_count}×`}
        </p>
      </div>
      <button
        type="button"
        onClick={onRemove}
        disabled={removing}
        className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-sm text-stone-500 hover:bg-red-50 hover:text-red-700 disabled:cursor-wait"
        aria-label={`Remove ${thing.name} from pantry`}
      >
        {removing ? <Spinner /> : "Remove"}
      </button>
    </li>
  );
}
