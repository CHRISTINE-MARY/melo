// Shapes of the Express API. Keep in sync with backend/src/modules/**.

export type MealType = "breakfast" | "lunch" | "dinner" | "snack" | "dessert";

export type DishSlot = "main" | "side_1" | "side_2" | "snack" | "dessert";

export type SavedSlot =
  | "breakfast_main"
  | "breakfast_side1"
  | "breakfast_side2"
  | "lunch_main"
  | "lunch_side1"
  | "lunch_side2"
  | "dinner_main"
  | "dinner_side1"
  | "dinner_side2"
  | "snack"
  | "dessert";

export type Craving = "something_fried" | "something_sweet" | "something_savoury";

export type DietPreference = "vegetarian" | "non_vegetarian" | "vegan" | "eggetarian";

// ---------- Auth / customer ----------

export interface AuthUser {
  id: string;
  email?: string;
  name?: string;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  age: number | null;
  weight_kg: number | string | null;
  allergens: string[];
  health_issues: string[];
  diet_preference: DietPreference | string;
  created_at?: string;
  updated_at?: string;
}

export interface MeResponse {
  authenticated: boolean;
  user: AuthUser;
  profileComplete: boolean;
  customer: Customer | null;
}

export interface ProfileInput {
  name: string;
  age: number | null;
  weight_kg: number | null;
  allergens: string[];
  health_issues: string[];
  diet_preference: DietPreference | string;
}

export interface ProfileResponse {
  message?: string;
  customer: Customer;
}

// ---------- Ingredients / pantry ----------

export interface NutritionPer100g {
  calories?: number;
  protein_g?: number;
  carbs_g?: number;
  fat_g?: number;
  fiber_g?: number;
  added_sugar_g?: number;
  sodium_mg?: number;
}

export interface Ingredient extends NutritionPer100g {
  id: string;
  name: string;
  category: string;
  food_type?: string;
}

export interface Essential extends NutritionPer100g {
  id: string;
  name: string;
  category: string;
  tier: "basic" | "extended" | string;
}

export interface PantryItem {
  id: string;
  is_available: boolean;
  usage_count: number;
  last_used_at: string | null;
  ingredient: Pick<Ingredient, "id" | "name" | "category"> | null;
  essential: Pick<Essential, "id" | "name" | "category" | "tier"> | null;
}

export interface PantryResponse {
  items: PantryItem[];
}

// ---------- Recipes ----------

export interface RecipeIngredient {
  source: "ingredient" | "essential";
  id: string;
  name: string;
  quantity_g: number;
}

export interface DishNutrition {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fiber_g: number;
  added_sugar_g: number;
  sodium_mg: number;
}

export interface Dish {
  slot: DishSlot;
  name: string;
  cuisine: string;
  estimated_minutes: number;
  matches_craving?: boolean;
  contains_non_veg?: boolean;
  ingredients: RecipeIngredient[];
  instructions: string;
  nutrition?: DishNutrition;
}

export interface RecipeFilters {
  meal: MealType;
  cuisine?: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving?: Craving;
}

export interface RankedIngredientSummary {
  id: string;
  name: string;
  score: number;
  noveltyScore: number;
  nutritionScore: number;
  mealScore: number;
  lastUsedAt: string | null;
}

export interface NutritionContext {
  todayIntake?: Nutrients;
  mealTarget?: Partial<Nutrients>;
  mealNeed?: Partial<Nutrients>;
  priority?: NutrientKey[];
}

export interface GenerateRecipesResponse {
  meal: MealType;
  cuisine?: string | null;
  top10: RankedIngredientSummary[];
  nutritionContext?: NutritionContext;
  dishes: Dish[];
}

export interface ChangeRecipeRequest extends RecipeFilters {
  changedSlot: DishSlot;
  changedRecipe: { name: string; slot: DishSlot };
  currentRecipes: { slot: DishSlot; name: string }[];
}

export type ChangeRecipeResponse = GenerateRecipesResponse;

export interface SaveRecipeRequest {
  meal: MealType;
  dish: Omit<Dish, "nutrition" | "matches_craving" | "contains_non_veg">;
}

export interface SavedRecipe {
  id: string;
  name: string;
  slot: SavedSlot;
  meal_type: MealType | string;
  cuisine: string | null;
  estimated_minutes?: number | null;
  low_effort?: boolean;
  instructions: string;
  ingredients: RecipeIngredient[];
  calories?: number | string;
  protein_g?: number | string;
  carbs_g?: number | string;
  fat_g?: number | string;
  fiber_g?: number | string;
  added_sugar_g?: number | string;
  sodium_mg?: number | string;
  hadthis?: boolean;
  updated_at?: string;
}

export interface SaveRecipeResponse {
  message?: string;
  recipe?: SavedRecipe;
}

export interface MarkHadResponse {
  recipe_id: string;
  recipe_name: string;
  hadthis: boolean;
  nutrition_added: DishNutrition;
  date: string;
}

// ---------- Nutrition ----------

export interface Nutrients {
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  addedSugar: number;
  sodium: number;
}

export type NutrientKey = keyof Nutrients;

export interface TodayNutrition {
  date: string;
  tracked: boolean;
  intake: Nutrients;
  target: Nutrients;
  remaining: Nutrients;
  exceeded: Nutrients;
  focus: NutrientKey[];
}

export interface RequirementStat {
  metDays: number;
  trackedDays: number;
  percentage: number;
  met: boolean;
}

export type WeeklyRequirements = Partial<Record<NutrientKey, RequirementStat>> & {
  trackedDays?: number;
};

export interface DailyNutrition {
  date: string;
  tracked: boolean;
  intake: Nutrients | null;
  remaining: Nutrients | null;
  exceeded: Nutrients | null;
  requirements: Record<NutrientKey, boolean> | null;
}

export interface FocusGap {
  nutrient: NutrientKey;
  average: number;
  target: number;
  gapPercent: number;
}

export interface WeeklyNutrition {
  week: { start: string; end: string };
  trackedDays: number;
  overallIntake: { total: Nutrients; averagePerDay: Nutrients };
  requirements: WeeklyRequirements;
  focusMore: FocusGap[];
  nutritionBalanceScore: number | null;
  daily: DailyNutrition[];
}

export interface OutsideFoodRequest {
  food_name: string;
  quantity_description: string;
  meal_type: MealType;
}

export interface OutsideFoodResponse {
  message?: string;
  estimated_nutrition?: DishNutrition;
  entry?: Record<string, unknown>;
}
