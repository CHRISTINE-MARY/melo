/**
 * In-browser mock of the Express API, enabled with NEXT_PUBLIC_USE_MOCK_API=true.
 * Returns the exact same response shapes as the real backend so components never
 * need to know which one they're talking to. State persists in localStorage.
 */
import type {
  Customer,
  Dish,
  DishNutrition,
  DishSlot,
  Essential,
  Ingredient,
  MealType,
  Nutrients,
  PantryItem,
  RecipeIngredient,
  SavedRecipe,
  SavedSlot,
} from "@/types/api";
import { toIsoDate } from "./format";

const STORAGE_KEY = "foodrev.mockDb";

const n = (calories: number, protein_g: number, carbs_g: number, fat_g: number, fiber_g: number, added_sugar_g = 0, sodium_mg = 0) => ({
  calories, protein_g, carbs_g, fat_g, fiber_g, added_sugar_g, sodium_mg,
});

const INGREDIENTS: Ingredient[] = [
  { id: "i-chicken", name: "Chicken", category: "Meat", food_type: "non_vegetarian", ...n(165, 31, 0, 3.6, 0, 0, 74) },
  { id: "i-egg", name: "Egg", category: "Eggs", food_type: "non_vegetarian", ...n(155, 13, 1.1, 11, 0, 0, 124) },
  { id: "i-fish", name: "Fish (Seer)", category: "Seafood", food_type: "non_vegetarian", ...n(134, 22, 0, 5, 0, 0, 60) },
  { id: "i-paneer", name: "Paneer", category: "Dairy", food_type: "vegetarian", ...n(265, 18, 1.2, 20, 0, 0, 18) },
  { id: "i-curd", name: "Curd", category: "Dairy", food_type: "vegetarian", ...n(60, 3.1, 4.7, 3.3, 0, 0, 46) },
  { id: "i-spinach", name: "Spinach", category: "Vegetables", food_type: "vegetarian", ...n(23, 2.9, 3.6, 0.4, 2.2, 0, 79) },
  { id: "i-carrot", name: "Carrot", category: "Vegetables", food_type: "vegetarian", ...n(41, 0.9, 10, 0.2, 2.8, 0, 69) },
  { id: "i-beans", name: "Green beans", category: "Vegetables", food_type: "vegetarian", ...n(31, 1.8, 7, 0.2, 3.4, 0, 6) },
  { id: "i-potato", name: "Potato", category: "Vegetables", food_type: "vegetarian", ...n(77, 2, 17, 0.1, 2.2, 0, 6) },
  { id: "i-tomato", name: "Tomato", category: "Vegetables", food_type: "vegetarian", ...n(18, 0.9, 3.9, 0.2, 1.2, 0, 5) },
  { id: "i-cauliflower", name: "Cauliflower", category: "Vegetables", food_type: "vegetarian", ...n(25, 1.9, 5, 0.3, 2, 0, 30) },
  { id: "i-okra", name: "Okra", category: "Vegetables", food_type: "vegetarian", ...n(33, 1.9, 7, 0.2, 3.2, 0, 7) },
  { id: "i-chickpeas", name: "Chickpeas", category: "Legumes", food_type: "vegetarian", ...n(164, 8.9, 27, 2.6, 7.6, 0, 7) },
  { id: "i-dal", name: "Toor dal", category: "Legumes", food_type: "vegetarian", ...n(343, 22, 63, 1.5, 15, 0, 17) },
  { id: "i-banana", name: "Banana", category: "Fruits", food_type: "vegetarian", ...n(89, 1.1, 23, 0.3, 2.6, 0, 1) },
  { id: "i-apple", name: "Apple", category: "Fruits", food_type: "vegetarian", ...n(52, 0.3, 14, 0.2, 2.4, 0, 1) },
  { id: "i-mushroom", name: "Mushroom", category: "Vegetables", food_type: "vegetarian", ...n(22, 3.1, 3.3, 0.3, 1, 0, 5) },
  { id: "i-tofu", name: "Tofu", category: "Soy", food_type: "vegetarian", ...n(76, 8, 1.9, 4.8, 0.3, 0, 7) },
];

const ESSENTIALS: Essential[] = [
  { id: "e-salt", name: "Salt", category: "Seasoning", tier: "basic", ...n(0, 0, 0, 0, 0, 0, 38758) },
  { id: "e-pepper", name: "Black pepper", category: "Seasoning", tier: "basic", ...n(251, 10, 64, 3.3, 25, 0, 20) },
  { id: "e-turmeric", name: "Turmeric", category: "Spices", tier: "basic", ...n(312, 9.7, 67, 3.3, 22, 0, 27) },
  { id: "e-chilli", name: "Chilli powder", category: "Spices", tier: "basic", ...n(282, 13, 50, 14, 35, 0, 2867) },
  { id: "e-cumin", name: "Cumin", category: "Spices", tier: "basic", ...n(375, 18, 44, 22, 11, 0, 168) },
  { id: "e-mustard", name: "Mustard seeds", category: "Spices", tier: "basic", ...n(508, 26, 28, 36, 12, 0, 13) },
  { id: "e-garam", name: "Garam masala", category: "Spices", tier: "extended", ...n(379, 15, 45, 15, 23, 0, 96) },
  { id: "e-oil", name: "Sunflower oil", category: "Oils & Fats", tier: "basic", ...n(884, 0, 0, 100, 0, 0, 0) },
  { id: "e-coconut-oil", name: "Coconut oil", category: "Oils & Fats", tier: "extended", ...n(862, 0, 0, 100, 0, 0, 0) },
  { id: "e-ghee", name: "Ghee", category: "Oils & Fats", tier: "extended", ...n(900, 0, 0, 100, 0, 0, 0) },
  { id: "e-onion", name: "Onion", category: "Aromatics", tier: "basic", ...n(40, 1.1, 9.3, 0.1, 1.7, 0, 4) },
  { id: "e-garlic", name: "Garlic", category: "Aromatics", tier: "basic", ...n(149, 6.4, 33, 0.5, 2.1, 0, 17) },
  { id: "e-ginger", name: "Ginger", category: "Aromatics", tier: "basic", ...n(80, 1.8, 18, 0.8, 2, 0, 13) },
  { id: "e-curry-leaves", name: "Curry leaves", category: "Aromatics", tier: "extended", ...n(108, 6.1, 18.7, 1, 6.4, 0, 0) },
  { id: "e-rice", name: "Rice", category: "Grains", tier: "basic", ...n(130, 2.7, 28, 0.3, 0.4, 0, 1) },
  { id: "e-atta", name: "Wheat flour (atta)", category: "Grains", tier: "basic", ...n(340, 13, 72, 2.5, 11, 0, 2) },
  { id: "e-oats", name: "Oats", category: "Grains", tier: "extended", ...n(389, 17, 66, 7, 11, 0, 2) },
  { id: "e-bread", name: "Bread", category: "Grains", tier: "extended", ...n(265, 9, 49, 3.2, 2.7, 5, 491) },
  { id: "e-sugar", name: "Sugar", category: "Sweeteners", tier: "basic", ...n(387, 0, 100, 0, 0, 100, 1) },
  { id: "e-jaggery", name: "Jaggery", category: "Sweeteners", tier: "extended", ...n(383, 0.4, 98, 0.1, 0, 95, 30) },
  { id: "e-milk", name: "Milk", category: "Dairy", tier: "basic", ...n(61, 3.2, 4.8, 3.3, 0, 0, 43) },
  { id: "e-coconut", name: "Grated coconut", category: "Other", tier: "extended", ...n(354, 3.3, 15, 33, 9, 0, 20) },
  { id: "e-lemon", name: "Lemon", category: "Other", tier: "extended", ...n(29, 1.1, 9.3, 0.3, 2.8, 0, 2) },
  { id: "e-soy-sauce", name: "Soy sauce", category: "Sauces", tier: "extended", ...n(53, 8, 4.9, 0.6, 0.8, 0.4, 5493) },
  { id: "e-ketchup", name: "Tomato ketchup", category: "Sauces", tier: "extended", ...n(112, 1.7, 26, 0.1, 0.3, 22, 907) },
];

interface MockPantryRow {
  id: string;
  ingredient_id: string | null;
  essential_id: string | null;
  is_available: boolean;
  usage_count: number;
  last_used_at: string | null;
}

interface MockDb {
  customer: Customer | null;
  pantry: MockPantryRow[];
  saved: SavedRecipe[];
  daily: Record<string, DishNutrition>;
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

function seed(): MockDb {
  const today = new Date();
  const daily: Record<string, DishNutrition> = {};
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));
  const samples = [
    n(1820, 52, 230, 61, 21, 18, 2100),
    n(1540, 41, 200, 49, 14, 31, 2550),
    n(2010, 63, 250, 70, 26, 12, 1900),
  ];
  // Seed some earlier days of this week, leave one gap to show "No data".
  for (let i = 0, d = new Date(monday); d < today; i++, d.setDate(d.getDate() + 1)) {
    if (i === 2) continue;
    daily[toIsoDate(d)] = samples[i % samples.length];
  }
  daily[toIsoDate(today)] = n(640, 22, 80, 21, 7, 9, 720);

  return {
    customer: null,
    pantry: [
      ...["i-chicken", "i-paneer", "i-spinach", "i-carrot", "i-beans", "i-egg"].map((id, i) => ({
        id: `ci-${id}`, ingredient_id: id, essential_id: null, is_available: true,
        usage_count: i, last_used_at: i ? daysAgo(i * 2) : null,
      })),
      ...ESSENTIALS.filter((e) => e.tier === "basic").map((e, i) => ({
        id: `ci-${e.id}`, ingredient_id: null, essential_id: e.id, is_available: true,
        usage_count: i % 4, last_used_at: daysAgo(i % 5),
      })),
    ],
    saved: [],
    daily,
  };
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as MockDb;
  } catch {}
  return seed();
}

function save(db: MockDb) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {}
}

const TARGETS: Nutrients = { calories: 2000, protein: 60, fat: 65, fiber: 25, addedSugar: 25, sodium: 2300 };
const LIMITS = new Set(["addedSugar", "sodium"]);
const KEYS = Object.keys(TARGETS) as (keyof Nutrients)[];

const toNutrients = (d?: DishNutrition): Nutrients => ({
  calories: d?.calories ?? 0,
  protein: d?.protein_g ?? 0,
  fat: d?.fat_g ?? 0,
  fiber: d?.fiber_g ?? 0,
  addedSugar: d?.added_sugar_g ?? 0,
  sodium: d?.sodium_mg ?? 0,
});

const round = (x: Nutrients): Nutrients =>
  Object.fromEntries(KEYS.map((k) => [k, Math.round(x[k] * 10) / 10])) as unknown as Nutrients;

const map = (fn: (k: keyof Nutrients) => number) =>
  round(Object.fromEntries(KEYS.map((k) => [k, fn(k)])) as unknown as Nutrients);

function addToDaily(db: MockDb, add: DishNutrition) {
  const today = toIsoDate(new Date());
  const cur = db.daily[today] ?? n(0, 0, 0, 0, 0, 0, 0);
  db.daily[today] = Object.fromEntries(
    Object.entries(cur).map(([k, v]) => [k, Math.round((v + Number(add[k as keyof DishNutrition] ?? 0)) * 10) / 10]),
  ) as unknown as DishNutrition;
}

function lookup(item: RecipeIngredient) {
  return item.source === "ingredient"
    ? INGREDIENTS.find((i) => i.id === item.id)
    : ESSENTIALS.find((e) => e.id === item.id);
}

function recipeNutrition(ingredients: RecipeIngredient[]): DishNutrition {
  const total = n(0, 0, 0, 0, 0, 0, 0);
  for (const item of ingredients) {
    const m = lookup(item);
    if (!m) continue;
    const f = item.quantity_g / 100;
    total.calories += (m.calories ?? 0) * f;
    total.protein_g += (m.protein_g ?? 0) * f;
    total.carbs_g += (m.carbs_g ?? 0) * f;
    total.fat_g += (m.fat_g ?? 0) * f;
    total.fiber_g += (m.fiber_g ?? 0) * f;
    total.added_sugar_g += (m.added_sugar_g ?? 0) * f;
    total.sodium_mg += (m.sodium_mg ?? 0) * f;
  }
  return Object.fromEntries(Object.entries(total).map(([k, v]) => [k, Math.round(v * 10) / 10])) as unknown as DishNutrition;
}

// ---------- Recipe templates ----------

type Template = Omit<Dish, "slot" | "nutrition"> & { kind: "main" | "side" | "snack" | "dessert" };
const ing = (id: string, quantity_g: number): RecipeIngredient => {
  const m = INGREDIENTS.find((i) => i.id === id);
  return m
    ? { source: "ingredient", id, name: m.name, quantity_g }
    : { source: "essential", id, name: ESSENTIALS.find((e) => e.id === id)?.name ?? id, quantity_g };
};

const TEMPLATES: Template[] = [
  { kind: "main", name: "Chicken Pepper Fry", cuisine: "Kerala", estimated_minutes: 30, contains_non_veg: true,
    ingredients: [ing("i-chicken", 150), ing("e-onion", 60), ing("e-pepper", 4), ing("e-coconut-oil", 10), ing("e-ginger", 8), ing("e-salt", 3)],
    instructions: "Marinate chicken with salt, turmeric and pepper for 10 minutes.\nHeat oil and sauté onion and ginger until golden.\nAdd chicken and cook covered on medium heat for 15 minutes.\nUncover, add crushed pepper and roast until dry." },
  { kind: "main", name: "Palak Paneer", cuisine: "North Indian", estimated_minutes: 25,
    ingredients: [ing("i-paneer", 120), ing("i-spinach", 150), ing("e-onion", 50), ing("e-garlic", 6), ing("e-oil", 8), ing("e-salt", 2)],
    instructions: "1. Blanch spinach for 2 minutes and blend to a purée. 2. Sauté onion and garlic in oil. 3. Add purée and simmer 5 minutes. 4. Add paneer cubes and cook 3 more minutes." },
  { kind: "main", name: "Egg Roast", cuisine: "Kerala", estimated_minutes: 20, contains_non_veg: true,
    ingredients: [ing("i-egg", 100), ing("e-onion", 80), ing("i-tomato", 60), ing("e-coconut-oil", 10), ing("e-chilli", 3), ing("e-salt", 2)],
    instructions: "Boil eggs and peel.\nSauté onions slowly until deep brown.\nAdd tomato and spices; cook to a thick masala.\nToss in eggs and coat well." },
  { kind: "main", name: "Chickpea Spinach Curry", cuisine: "Indian", estimated_minutes: 25,
    ingredients: [ing("i-chickpeas", 150), ing("i-spinach", 80), ing("e-onion", 50), ing("i-tomato", 60), ing("e-oil", 8), ing("e-salt", 2)],
    instructions: "Sauté onion and tomato with spices.\nAdd cooked chickpeas and a cup of water.\nSimmer 10 minutes, then stir in spinach until wilted." },
  { kind: "side", name: "Steamed Rice", cuisine: "Indian", estimated_minutes: 15,
    ingredients: [ing("e-rice", 150)], instructions: "Rinse rice.\nCook with 2 cups water until tender.\nRest covered for 5 minutes." },
  { kind: "side", name: "Carrot Beans Thoran", cuisine: "Kerala", estimated_minutes: 15,
    ingredients: [ing("i-carrot", 60), ing("i-beans", 60), ing("e-coconut", 20), ing("e-mustard", 2), ing("e-coconut-oil", 5), ing("e-salt", 1)],
    instructions: "Splutter mustard seeds in oil.\nAdd chopped carrot and beans with salt.\nCook covered 6 minutes, then mix in grated coconut." },
  { kind: "side", name: "Cucumber-free Raita", cuisine: "Indian", estimated_minutes: 5,
    ingredients: [ing("i-curd", 120), ing("i-carrot", 30), ing("e-cumin", 1), ing("e-salt", 1)],
    instructions: "Whisk curd.\nFold in grated carrot, roasted cumin and salt." },
  { kind: "side", name: "Phulka", cuisine: "North Indian", estimated_minutes: 15,
    ingredients: [ing("e-atta", 60)], instructions: "Knead atta with water into soft dough.\nRoll thin and cook on a hot tawa, then puff on flame." },
  { kind: "snack", name: "Masala Omelette Toast", cuisine: "Indian", estimated_minutes: 10, contains_non_veg: true,
    ingredients: [ing("i-egg", 100), ing("e-bread", 50), ing("e-onion", 20), ing("e-oil", 5), ing("e-salt", 1)],
    instructions: "Beat eggs with onion and salt.\nPour into a hot oiled pan and place bread on top.\nFlip and cook until golden." },
  { kind: "snack", name: "Crispy Paneer Bites", cuisine: "Indian", estimated_minutes: 15, matches_craving: true,
    ingredients: [ing("i-paneer", 100), ing("e-atta", 15), ing("e-chilli", 2), ing("e-oil", 15), ing("e-salt", 1)],
    instructions: "Coat paneer cubes in spiced flour.\nShallow fry until crisp on all sides." },
  { kind: "dessert", name: "Banana Jaggery Pancakes", cuisine: "Kerala", estimated_minutes: 15, matches_craving: true,
    ingredients: [ing("i-banana", 100), ing("e-atta", 40), ing("e-jaggery", 15), ing("e-milk", 60), ing("e-ghee", 5)],
    instructions: "Mash banana and mix with atta, jaggery and milk.\nCook small pancakes in ghee until golden on both sides." },
  { kind: "dessert", name: "Carrot Kheer", cuisine: "Indian", estimated_minutes: 25,
    ingredients: [ing("i-carrot", 80), ing("e-milk", 200), ing("e-sugar", 15), ing("e-ghee", 3)],
    instructions: "Sauté grated carrot in ghee.\nAdd milk and simmer until thick.\nStir in sugar and serve warm or chilled." },
];

const pick = <T,>(list: T[], exclude: string[] = [], key: (t: T) => string) => {
  const pool = list.filter((t) => !exclude.includes(key(t)));
  return (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length || list.length))];
};

function buildDish(t: Template, slot: DishSlot, cuisine?: string): Dish {
  const { kind: _kind, ...rest } = t;
  void _kind;
  return { ...rest, slot, cuisine: cuisine && cuisine !== "Any" ? cuisine : t.cuisine, nutrition: recipeNutrition(t.ingredients) };
}

function generateDish(meal: MealType, slot: DishSlot, nonVeg: boolean, cuisine?: string, exclude: string[] = []) {
  const kind = meal === "snack" || meal === "dessert" ? meal : slot === "main" ? "main" : "side";
  const options = TEMPLATES.filter((t) => t.kind === kind && (nonVeg || !t.contains_non_veg));
  return buildDish(pick(options, exclude, (t) => t.name), slot, cuisine);
}

function top10(db: MockDb) {
  return db.pantry
    .filter((p) => p.is_available && p.ingredient_id)
    .map((p) => INGREDIENTS.find((i) => i.id === p.ingredient_id)!)
    .slice(0, 10)
    .map((i, idx) => ({
      id: i.id, name: i.name, score: 0.9 - idx * 0.05, noveltyScore: 0.8, nutritionScore: 0.7, mealScore: 0.75, lastUsedAt: null,
    }));
}

// ---------- Router ----------

class MockHttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

function pantryView(db: MockDb): PantryItem[] {
  return db.pantry
    .filter((p) => p.is_available)
    .map((p) => {
      const i = p.ingredient_id ? INGREDIENTS.find((x) => x.id === p.ingredient_id) : null;
      const e = p.essential_id ? ESSENTIALS.find((x) => x.id === p.essential_id) : null;
      return {
        id: p.id, is_available: p.is_available, usage_count: p.usage_count, last_used_at: p.last_used_at,
        ingredient: i ? { id: i.id, name: i.name, category: i.category } : null,
        essential: e ? { id: e.id, name: e.name, category: e.category, tier: e.tier } : null,
      };
    });
}

function today(db: MockDb) {
  const date = toIsoDate(new Date());
  const intake = round(toNutrients(db.daily[date]));
  const deficits = KEYS.filter((k) => !LIMITS.has(k))
    .map((k) => [k, (TARGETS[k] - intake[k]) / TARGETS[k]] as const)
    .filter(([, d]) => d > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([k]) => k);
  return {
    date,
    tracked: Boolean(db.daily[date]),
    intake,
    target: TARGETS,
    remaining: map((k) => Math.max(0, TARGETS[k] - intake[k])),
    exceeded: map((k) => Math.max(0, intake[k] - TARGETS[k])),
    focus: deficits,
  };
}

function week(db: MockDb) {
  const now = new Date();
  const end = toIsoDate(now);
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const start = toIsoDate(monday);
  const rows = Object.entries(db.daily).filter(([d]) => d >= start && d <= end).sort();
  const met = (k: keyof Nutrients, v: number) => (LIMITS.has(k) ? v <= TARGETS[k] : v >= TARGETS[k]);

  const daily = [];
  for (const d = new Date(monday); toIsoDate(d) <= end; d.setDate(d.getDate() + 1)) {
    const date = toIsoDate(d);
    const row = db.daily[date];
    if (!row) {
      daily.push({ date, tracked: false, intake: null, remaining: null, exceeded: null, requirements: null });
      continue;
    }
    const intake = round(toNutrients(row));
    daily.push({
      date, tracked: true, intake,
      remaining: map((k) => Math.max(0, TARGETS[k] - intake[k])),
      exceeded: map((k) => Math.max(0, intake[k] - TARGETS[k])),
      requirements: Object.fromEntries(KEYS.map((k) => [k, met(k, intake[k])])),
    });
  }

  const trackedDays = rows.length;
  const total = map((k) => rows.reduce((s, [, r]) => s + toNutrients(r)[k], 0));
  const avg = map((k) => (trackedDays ? total[k] / trackedDays : 0));
  const requirements = trackedDays
    ? Object.fromEntries(
        KEYS.map((k) => {
          const metDays = rows.filter(([, r]) => met(k, toNutrients(r)[k])).length;
          return [k, { metDays, trackedDays, percentage: Math.round((metDays / trackedDays) * 1000) / 10, met: metDays === trackedDays }];
        }),
      )
    : { trackedDays: 0 };
  const focusMore = KEYS.map((k) => {
    const gap = LIMITS.has(k) ? (avg[k] - TARGETS[k]) / TARGETS[k] : (TARGETS[k] - avg[k]) / TARGETS[k];
    return { nutrient: k, average: avg[k], target: TARGETS[k], gapPercent: Math.round(Math.max(0, gap) * 1000) / 10 };
  })
    .filter((g) => g.gapPercent > 0)
    .sort((a, b) => b.gapPercent - a.gapPercent);
  const score = trackedDays
    ? Math.round(
        KEYS.reduce((s, k) => {
          const ratio = avg[k] / TARGETS[k];
          const part = LIMITS.has(k) ? Math.max(0, Math.min(1, 1 - ratio)) : k === "protein" || k === "fiber" ? Math.min(1, ratio) : Math.max(0, 1 - Math.abs(1 - ratio));
          return s + part * 100;
        }, 0) / KEYS.length,
      )
    : null;

  return {
    week: { start, end },
    trackedDays,
    overallIntake: { total, averagePerDay: avg },
    requirements,
    focusMore,
    nutritionBalanceScore: score,
    daily,
  };
}

const MEAL_SLOTS: Record<string, DishSlot[]> = {
  breakfast: ["main", "side_1", "side_2"],
  lunch: ["main", "side_1", "side_2"],
  dinner: ["main", "side_1", "side_2"],
  snack: ["snack"],
  dessert: ["dessert"],
};

function savedSlot(meal: MealType, slot: DishSlot): SavedSlot {
  if (meal === "snack" || meal === "dessert") return meal;
  return `${meal}_${slot.replace("_", "")}` as SavedSlot;
}

async function route(method: string, path: string, body: Record<string, unknown> | undefined) {
  const db = load();
  const url = new URL(path, "http://mock");
  const p = url.pathname;

  const requireCustomer = () => {
    if (!db.customer) throw new MockHttpError(404, "Customer profile not found");
    return db.customer;
  };

  if (method === "GET" && p === "/api/auth/me") {
    return {
      authenticated: true,
      user: { id: "mock-user", email: "demo@example.com", name: "Demo User" },
      profileComplete: Boolean(db.customer),
      customer: db.customer,
    };
  }

  if (p === "/api/customers/profile") {
    if (method === "GET") return { customer: requireCustomer() };
    if (method === "POST" || method === "PATCH") {
      if (method === "POST" && (!body?.name || !body?.diet_preference))
        throw new MockHttpError(400, "Name and diet preference are required");
      db.customer = {
        ...(db.customer ?? { id: "mock-user", email: "demo@example.com" }),
        ...(body as Partial<Customer>),
      } as Customer;
      save(db);
      return { message: method === "POST" ? "Customer profile created" : "Profile updated", customer: db.customer };
    }
  }

  if (method === "GET" && p === "/api/ingredients") {
    const q = (url.searchParams.get("search") ?? "").toLowerCase();
    return { ingredients: INGREDIENTS.filter((i) => i.name.toLowerCase().includes(q)) };
  }
  if (method === "GET" && p === "/api/ingredients/essentials") {
    const q = (url.searchParams.get("search") ?? "").toLowerCase();
    return { essentials: ESSENTIALS.filter((i) => i.name.toLowerCase().includes(q)) };
  }

  if (method === "GET" && p === "/api/pantry") return { items: pantryView(db) };

  const pantryMatch = p.match(/^\/api\/pantry\/(ingredients|essentials)(?:\/([^/]+))?$/);
  if (pantryMatch) {
    const kind = pantryMatch[1] === "ingredients" ? "ingredient_id" : "essential_id";
    const id = method === "DELETE" ? decodeURIComponent(pantryMatch[2] ?? "") : String(body?.[kind] ?? "");
    if (!id) throw new MockHttpError(400, `${kind} is required`);
    const row = db.pantry.find((r) => r[kind] === id);
    if (method === "DELETE") {
      if (!row || !row.is_available) throw new MockHttpError(404, "Item not found in pantry");
      row.is_available = false;
    } else if (row) {
      row.is_available = true;
    } else {
      db.pantry.push({
        id: `ci-${id}`, ingredient_id: kind === "ingredient_id" ? id : null,
        essential_id: kind === "essential_id" ? id : null, is_available: true, usage_count: 0, last_used_at: null,
      });
    }
    save(db);
    return { message: "ok" };
  }

  if (method === "POST" && p === "/api/recipes/generate") {
    const meal = body?.meal as MealType;
    if (!MEAL_SLOTS[meal]) throw new MockHttpError(400, "Invalid meal type.");
    const view = pantryView(db);
    if (view.filter((v) => v.ingredient).length < 2 || view.filter((v) => v.essential).length < 2)
      throw new MockHttpError(400, "You need at least 2 main ingredients and 2 essentials in your pantry.");
    const nonVeg = Boolean(body?.nonVeg);
    const cuisine = body?.cuisine as string | undefined;
    const used: string[] = [];
    const dishes = MEAL_SLOTS[meal].map((slot) => {
      const d = generateDish(meal, slot, nonVeg, cuisine, used);
      used.push(d.name);
      return d;
    });
    const t = today(db);
    return {
      meal, cuisine: cuisine ?? null, top10: top10(db),
      nutritionContext: { todayIntake: t.intake, mealTarget: {}, mealNeed: {}, priority: t.focus.length ? t.focus : ["protein", "fiber"] },
      dishes,
    };
  }

  if (method === "POST" && p === "/api/recipes/change") {
    const meal = body?.meal as MealType;
    const changedSlot = body?.changedSlot as DishSlot;
    const current = (body?.currentRecipes as { slot: DishSlot; name: string }[]) ?? [];
    const replacement = generateDish(meal, changedSlot, Boolean(body?.nonVeg), body?.cuisine as string, current.map((c) => c.name));
    return {
      meal, top10: top10(db),
      dishes: current.map((c) => (c.slot === changedSlot ? replacement : { ...c })),
    };
  }

  if (method === "POST" && p === "/api/recipes/save") {
    requireCustomer();
    const meal = body?.meal as MealType;
    const dish = body?.dish as Dish;
    const slot = savedSlot(meal, dish.slot);
    const nutr = recipeNutrition(dish.ingredients);
    const recipe: SavedRecipe = {
      id: `r-${Date.now()}`, name: dish.name, slot, meal_type: meal, cuisine: dish.cuisine,
      estimated_minutes: dish.estimated_minutes, instructions: dish.instructions, ingredients: dish.ingredients,
      ...nutr, updated_at: new Date().toISOString(),
    };
    db.saved = [...db.saved.filter((r) => r.slot !== slot), recipe];
    save(db);
    return { message: "Recipe saved", recipe };
  }

  if (method === "GET" && p === "/api/recipes/saved") return { recipes: db.saved };

  const hadMatch = p.match(/^\/api\/recipes\/([^/]+)\/had$/);
  if (method === "POST" && hadMatch) {
    const recipe = db.saved.find((r) => r.id === decodeURIComponent(hadMatch[1]));
    if (!recipe) throw new MockHttpError(404, "Recipe not found");
    const added = recipeNutrition(recipe.ingredients);
    addToDaily(db, added);
    save(db);
    return { recipe_id: recipe.id, recipe_name: recipe.name, nutrition_added: added, date: toIsoDate(new Date()) };
  }

  if (method === "GET" && p === "/api/nutrition/today") return today(db);
  if (method === "GET" && p === "/api/nutrition/week") return week(db);

  if (method === "POST" && p === "/api/nutrition/food") {
    if (!body?.food_name) throw new MockHttpError(400, "food_name is required");
    const estimate = n(520, 18, 62, 21, 4, 3, 890);
    addToDaily(db, estimate);
    save(db);
    return { message: "Food added", estimated_nutrition: estimate };
  }

  throw new MockHttpError(404, `Mock route not found: ${method} ${p}`);
}

export async function mockFetch(method: string, path: string, body?: unknown): Promise<Response> {
  const slow = path.startsWith("/api/recipes/generate") || path.startsWith("/api/recipes/change") || path.startsWith("/api/nutrition/food");
  await delay(slow ? 1400 : 350);
  try {
    const data = await route(method, path, body as Record<string, unknown> | undefined);
    return new Response(JSON.stringify(data), { status: 200, headers: { "Content-Type": "application/json" } });
  } catch (err) {
    const status = err instanceof MockHttpError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Mock error";
    return new Response(JSON.stringify({ message }), { status, headers: { "Content-Type": "application/json" } });
  }
}
