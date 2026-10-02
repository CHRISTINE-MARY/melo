export type MealType =
  | "breakfast"
  | "lunch"
  | "dinner"
  | "snack"
  | "dessert";

export type DishSlot =
  | "main"
  | "side_1"
  | "side_2"
  | "snack"
  | "dessert";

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

export type Nutrients = {
  calories: number;
  protein: number;
  fat: number;
  fiber: number;
  addedSugar: number;
  sodium: number;
};

export type PantryItem = {
  id: string;
  source: "ingredient" | "essential";
  name: string;
  category: string;

  foodType: "vegetarian" | "non_vegetarian";

  breakfastScore?: number;
  lunchScore?: number;
  dinnerScore?: number;
  dessertScore?: number;
  snackScore?: number;

  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  fiber: number;
  addedSugar: number;
  sodium: number;

  usageCount: number;
  lastUsedAt: string | null;
};

export type RankedIngredient = PantryItem & {
  score: number;
  noveltyScore: number;
  nutritionScore: number;
  mealScore: number;
};