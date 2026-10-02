"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/common/Button";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { ALLERGENS, HEALTH_ISSUES } from "@/lib/format";
import type { Customer, ProfileInput } from "@/types/api";
import { ChipMultiSelect } from "./ChipMultiSelect";
import { DietSelector } from "./DietSelector";

const inputClass =
  "mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none";

export function profileFromCustomer(c: Partial<Customer> | null | undefined, fallbackName = ""): ProfileInput {
  return {
    name: c?.name ?? fallbackName,
    age: c?.age ?? null,
    weight_kg: c?.weight_kg != null ? Number(c.weight_kg) : null,
    allergens: c?.allergens ?? [],
    health_issues: c?.health_issues ?? [],
    diet_preference: c?.diet_preference ?? "",
  };
}

export function ProfileForm({
  initial,
  onSubmit,
  submitLabel,
  savingLabel = "Saving...",
}: {
  initial: ProfileInput;
  onSubmit: (input: ProfileInput) => Promise<void>;
  submitLabel: string;
  savingLabel?: string;
}) {
  const [form, setForm] = useState<ProfileInput>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const set = <K extends keyof ProfileInput>(key: K, v: ProfileInput[K]) => setForm((f) => ({ ...f, [key]: v }));
  const toNumber = (s: string) => (s === "" ? null : Number(s));

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) return setError("Please enter your name.");
    if (!form.diet_preference) return setError("Please choose a diet preference.");
    setSaving(true);
    setError(null);
    try {
      await onSubmit({ ...form, name: form.name.trim() });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block text-sm font-medium text-stone-700 sm:col-span-3">
          Name <span className="text-red-600">*</span>
          <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} required maxLength={120} autoComplete="name" />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Age
          <input
            className={inputClass}
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            value={form.age ?? ""}
            onChange={(e) => set("age", toNumber(e.target.value))}
          />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Weight (kg)
          <input
            className={inputClass}
            type="number"
            inputMode="decimal"
            min={1}
            max={400}
            step="0.1"
            value={form.weight_kg ?? ""}
            onChange={(e) => set("weight_kg", toNumber(e.target.value))}
          />
        </label>
      </div>

      <DietSelector value={form.diet_preference} onChange={(v) => set("diet_preference", v)} />

      <ChipMultiSelect
        label="Allergens"
        hint="Recipes will avoid these ingredients."
        options={ALLERGENS}
        value={form.allergens}
        onChange={(v) => set("allergens", v)}
        addPlaceholder="Add another allergen"
      />

      <ChipMultiSelect
        label="Health conditions"
        hint="Only select conditions you have. Leave empty if none."
        options={HEALTH_ISSUES}
        value={form.health_issues}
        onChange={(v) => set("health_issues", v)}
        addPlaceholder="Add another condition"
      />

      {error != null && <ErrorMessage error={error} compact />}

      <Button type="submit" size="lg" loading={saving} loadingText={savingLabel}>
        {submitLabel}
      </Button>
    </form>
  );
}
