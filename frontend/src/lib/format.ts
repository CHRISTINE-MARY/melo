import type { DishNutrition, DishSlot, MealType, NutrientKey, SavedSlot } from "@/types/api";

export const NUTRIENTS: { key: NutrientKey; label: string; unit: string; isLimit: boolean }[] = [
  { key: "calories", label: "Calories", unit: "kcal", isLimit: false },
  { key: "protein", label: "Protein", unit: "g", isLimit: false },
  { key: "fat", label: "Fat", unit: "g", isLimit: false },
  { key: "fiber", label: "Fiber", unit: "g", isLimit: false },
  { key: "addedSugar", label: "Added sugar", unit: "g", isLimit: true },
  { key: "sodium", label: "Sodium", unit: "mg", isLimit: true },
];

export const nutrientMeta = (key: string) =>
  NUTRIENTS.find((n) => n.key === key) ?? { key, label: key, unit: "", isLimit: false };

export const DISH_NUTRIENTS: { key: keyof DishNutrition; label: string; unit: string }[] = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein_g", label: "Protein", unit: "g" },
  { key: "carbs_g", label: "Carbs", unit: "g" },
  { key: "fat_g", label: "Fat", unit: "g" },
  { key: "fiber_g", label: "Fiber", unit: "g" },
  { key: "added_sugar_g", label: "Added sugar", unit: "g" },
  { key: "sodium_mg", label: "Sodium", unit: "mg" },
];

export const MEAL_TYPES: { value: MealType; label: string; emoji: string }[] = [
  { value: "breakfast", label: "Breakfast", emoji: "🍳" },
  { value: "lunch", label: "Lunch", emoji: "🍛" },
  { value: "dinner", label: "Dinner", emoji: "🍲" },
  { value: "snack", label: "Snack", emoji: "🥨" },
  { value: "dessert", label: "Dessert", emoji: "🍮" },
];

export const isFullMeal = (meal: MealType) =>
  meal === "breakfast" || meal === "lunch" || meal === "dinner";

export const SLOT_LABELS: Record<DishSlot, string> = {
  main: "Main",
  side_1: "Side 1",
  side_2: "Side 2",
  snack: "Snack",
  dessert: "Dessert",
};

export const SAVED_GROUPS: { meal: MealType; label: string; slots: { slot: SavedSlot; label: string }[] }[] = [
  ...(["breakfast", "lunch", "dinner"] as const).map((meal) => ({
    meal,
    label: meal[0].toUpperCase() + meal.slice(1),
    slots: [
      { slot: `${meal}_main` as SavedSlot, label: "Main" },
      { slot: `${meal}_side1` as SavedSlot, label: "Side 1" },
      { slot: `${meal}_side2` as SavedSlot, label: "Side 2" },
    ],
  })),
  { meal: "snack", label: "Snack", slots: [{ slot: "snack", label: "Snack" }] },
  { meal: "dessert", label: "Dessert", slots: [{ slot: "dessert", label: "Dessert" }] },
];

export const CUISINES = [
  "Any",
  "Indian",
  "Kerala",
  "South Indian",
  "North Indian",
  "Italian",
  "Chinese",
  "Korean",
  "Mexican",
  "Thai",
  "Mediterranean",
  "Continental",
];

export const CRAVINGS = [
  { value: "", label: "None" },
  { value: "something_fried", label: "Something fried" },
  { value: "something_sweet", label: "Something sweet" },
  { value: "something_savoury", label: "Something savoury" },
] as const;

export const DIETS = [
  { value: "vegetarian", label: "Vegetarian", hint: "No meat, fish or eggs" },
  { value: "eggetarian", label: "Eggetarian", hint: "Vegetarian plus eggs" },
  { value: "vegan", label: "Vegan", hint: "No animal products" },
  { value: "non_vegetarian", label: "Non-vegetarian", hint: "Everything" },
];

export const ALLERGENS = [
  "peanuts",
  "tree_nuts",
  "milk",
  "eggs",
  "soy",
  "wheat",
  "gluten",
  "fish",
  "shellfish",
  "sesame",
  "mustard",
];

export const HEALTH_ISSUES = [
  "diabetes",
  "hypertension",
  "high_cholesterol",
  "pcos",
  "thyroid",
  "lactose_intolerance",
  "ibs",
  "kidney_disease",
  "anemia",
];

/** "tree_nuts" -> "Tree nuts" */
export const humanize = (value: string) => {
  const s = value.replace(/[_-]+/g, " ").trim();
  return s ? s[0].toUpperCase() + s.slice(1) : s;
};

export const num = (value: number | string | null | undefined, digits = 0) => {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-IN", { maximumFractionDigits: digits });
};

export const formatNutrient = (value: number | string | null | undefined, unit: string) =>
  `${num(value, unit === "kcal" || unit === "mg" ? 0 : 1)}${unit === "kcal" ? " kcal" : unit}`;

/** Parses "2026-09-28" as a local date (no timezone shift). */
export const parseDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const toIsoDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export const formatDay = (iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "long" }) =>
  parseDate(iso).toLocaleDateString("en-IN", opts);

export const timeAgo = (iso: string | null) => {
  if (!iso) return "Never used";
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return "Used today";
  if (days === 1) return "Used yesterday";
  if (days < 30) return `Used ${days} days ago`;
  return `Used ${Math.floor(days / 30)} mo ago`;
};

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
};

/** Splits LLM instructions into readable steps, stripping any existing numbering. */
export function parseSteps(instructions: string): string[] {
  const text = (instructions ?? "").trim();
  if (!text) return [];
  let parts = text.split(/\r?\n+/);
  if (parts.length === 1) {
    const numbered = text.split(/\s*(?:^|\s)(?:step\s*)?\d+[.):]\s+/i).filter(Boolean);
    parts = numbered.length > 1 ? numbered : text.split(/(?<=[.!])\s+(?=[A-Z])/);
  }
  return parts
    .map((p) => p.replace(/^\s*(?:step\s*)?\d+\s*[.):-]\s*/i, "").replace(/^[-*•]\s*/, "").trim())
    .filter(Boolean);
}

export const sumDishNutrition = (items: (DishNutrition | undefined)[]): DishNutrition =>
  items.reduce<DishNutrition>(
    (acc, n) => {
      if (!n) return acc;
      for (const { key } of DISH_NUTRIENTS) acc[key] += Number(n[key] ?? 0);
      return acc;
    },
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0, added_sugar_g: 0, sodium_mg: 0 },
  );
