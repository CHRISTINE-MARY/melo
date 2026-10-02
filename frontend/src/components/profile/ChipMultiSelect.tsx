"use client";

import { useState, type KeyboardEvent } from "react";
import { humanize } from "@/lib/format";

/** Multi-select chips with an "add your own" input. Values are stored as snake_case strings. */
export function ChipMultiSelect({
  label,
  hint,
  options,
  value,
  onChange,
  addPlaceholder,
}: {
  label: string;
  hint?: string;
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  addPlaceholder: string;
}) {
  const [custom, setCustom] = useState("");
  const all = [...options, ...value.filter((v) => !options.includes(v))];

  const toggle = (opt: string) => onChange(value.includes(opt) ? value.filter((v) => v !== opt) : [...value, opt]);

  const addCustom = () => {
    const v = custom.trim().toLowerCase().replace(/\s+/g, "_");
    if (v && !value.includes(v)) onChange([...value, v]);
    setCustom("");
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addCustom();
    }
  };

  return (
    <fieldset>
      <legend className="text-sm font-medium text-stone-700">{label}</legend>
      {hint && <p className="text-xs text-stone-500">{hint}</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        {all.map((opt) => {
          const on = value.includes(opt);
          return (
            <button
              key={opt}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(opt)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                on ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-stone-300 bg-white text-stone-600 hover:bg-stone-50"
              }`}
            >
              {on && <span aria-hidden="true">✓ </span>}
              {humanize(opt)}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex max-w-sm gap-2">
        <input
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
          onKeyDown={onKey}
          placeholder={addPlaceholder}
          className="block w-full rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
        />
        <button type="button" onClick={addCustom} disabled={!custom.trim()} className="rounded-lg px-3 text-sm font-medium text-emerald-700 hover:bg-emerald-50 disabled:text-stone-400">
          Add
        </button>
      </div>
    </fieldset>
  );
}
