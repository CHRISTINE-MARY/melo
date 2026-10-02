import { DIETS } from "@/lib/format";

export function DietSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-stone-700">
        Diet preference <span className="text-red-600">*</span>
      </legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-2" role="radiogroup">
        {DIETS.map((d) => {
          const on = value === d.value;
          return (
            <label
              key={d.value}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition-colors ${
                on ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : "border-stone-200 bg-white hover:bg-stone-50"
              }`}
            >
              <input
                type="radio"
                name="diet_preference"
                value={d.value}
                checked={on}
                onChange={() => onChange(d.value)}
                className="mt-1 accent-emerald-600"
                required
              />
              <span>
                <span className="block text-sm font-medium text-stone-900">{d.label}</span>
                <span className="block text-xs text-stone-500">{d.hint}</span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
