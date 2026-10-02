"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/common/Button";
import { ErrorMessage } from "@/components/common/ErrorMessage";
import { Modal } from "@/components/common/Modal";
import { useToast } from "@/components/common/Toast";
import { addOutsideFood } from "@/lib/api";
import { MEAL_TYPES } from "@/lib/format";
import type { MealType } from "@/types/api";

const defaultMeal = (): MealType => {
  const h = new Date().getHours();
  if (h < 11) return "breakfast";
  if (h < 16) return "lunch";
  if (h < 19) return "snack";
  return "dinner";
};

export function AddFoodModal({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const toast = useToast();
  const [foodName, setFoodName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [meal, setMeal] = useState<MealType>(defaultMeal);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const close = () => {
    if (submitting) return;
    setError(null);
    onClose();
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!foodName.trim() || !quantity.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await addOutsideFood({ food_name: foodName.trim(), quantity_description: quantity.trim(), meal_type: meal });
      toast.success(`Added ${foodName.trim()} (estimated) to today's nutrition`);
      setFoodName("");
      setQuantity("");
      onAdded();
      onClose();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const input =
    "mt-1 block w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-stone-900 placeholder:text-stone-400 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 focus:outline-none";

  return (
    <Modal open={open} onClose={close} title="Add food I ate">
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          For restaurant, packaged or other food. Nutrition is <strong>estimated</strong> by AI and may not be exact.
        </p>
        <label className="block text-sm font-medium text-stone-700">
          Food name
          <input className={input} value={foodName} onChange={(e) => setFoodName(e.target.value)} placeholder="e.g. Chicken biryani" required maxLength={200} />
        </label>
        <label className="block text-sm font-medium text-stone-700">
          Quantity
          <input className={input} value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 1 plate" required maxLength={120} />
        </label>
        <fieldset>
          <legend className="text-sm font-medium text-stone-700">Meal</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {MEAL_TYPES.map((m) => (
              <button
                key={m.value}
                type="button"
                onClick={() => setMeal(m.value)}
                aria-pressed={meal === m.value}
                className={`rounded-full border px-3 py-1.5 text-sm ${
                  meal === m.value ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-stone-300 text-stone-600 hover:bg-stone-50"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </fieldset>
        {error != null && <ErrorMessage error={error} compact />}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={close} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} loadingText="Estimating nutrition..." disabled={!foodName.trim() || !quantity.trim()}>
            Add food
          </Button>
        </div>
      </form>
    </Modal>
  );
}
