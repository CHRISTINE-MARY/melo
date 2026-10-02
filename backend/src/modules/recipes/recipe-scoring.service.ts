import {
  MealType,
  PantryItem,
  RankedIngredient,
} from "./recipe.types";

const RECENCY_TAU_DAYS = 7;

function getDaysSince(
  lastUsedAt: string | null
): number {
  if (!lastUsedAt) {
    return Infinity;
  }

  const last = new Date(lastUsedAt).getTime();
  const now = Date.now();

  return Math.max(
    0,
    (now - last) / (1000 * 60 * 60 * 24)
  );
}

function getNoveltyScore(
  lastUsedAt: string | null
): number {
  const days = getDaysSince(lastUsedAt);

  if (!Number.isFinite(days)) {
    return 1;
  }

  return 1 - Math.exp(
    -days / RECENCY_TAU_DAYS
  );
}

function getMealScore(
  ingredient: PantryItem,
  meal: MealType
): number {
  switch (meal) {
    case "breakfast":
      return ingredient.breakfastScore ?? 0;

    case "lunch":
      return ingredient.lunchScore ?? 0;

    case "dinner":
      return ingredient.dinnerScore ?? 0;

    case "snack":
      return ingredient.snackScore ?? 0;

    case "dessert":
      return ingredient.dessertScore ?? 0;
  }
}

function getNutritionScore(
  ingredient: PantryItem,
  mealNeed: {
    calories: number;
    protein: number;
    fat: number;
    fiber: number;
  },
  priority: string[]
): number {
  const values: Record<string, number> = {
    protein: ingredient.protein,
    fiber: ingredient.fiber,
    calories: ingredient.calories,
    fat: ingredient.fat,
  };

  const needs: Record<string, number> = {
    protein: mealNeed.protein,
    fiber: mealNeed.fiber,
    calories: mealNeed.calories,
    fat: mealNeed.fat,
  };

  const weights = [1.0, 0.8, 0.6, 0.4];

  let result = 0;
  let totalWeight = 0;

  priority.forEach((nutrient, index) => {
    const value = values[nutrient] ?? 0;
    const need = needs[nutrient] ?? 0;

    if (need <= 0) {
      return;
    }

    const contribution = Math.min(
      value / need,
      1
    );

    const weight = weights[index] ?? 0.25;

    result += contribution * weight;
    totalWeight += weight;
  });

  if (totalWeight === 0) {
    return 0;
  }

  return result / totalWeight;
}

export function rankIngredients({
  ingredients,
  meal,
  mealNeed,
  priority,
  addedSugarLimit,
  sodiumLimit,
}: {
  ingredients: PantryItem[];
  meal: MealType;
  mealNeed: {
    calories: number;
    protein: number;
    fat: number;
    fiber: number;
  };
  priority: string[];
  addedSugarLimit: number;
  sodiumLimit: number;
}): RankedIngredient[] {
  return ingredients
    .map((ingredient) => {
      const noveltyScore =
        getNoveltyScore(
          ingredient.lastUsedAt
        );

      const mealScore =
        getMealScore(
          ingredient,
          meal
        ) / 10;

      const nutritionScore =
        getNutritionScore(
          ingredient,
          mealNeed,
          priority
        );

      // Added sugar and sodium are limits,
      // so they reduce the score rather than
      // increase it.
      const sugarPenalty =
        addedSugarLimit > 0
          ? Math.min(
              ingredient.addedSugar /
                addedSugarLimit,
              1
            )
          : ingredient.addedSugar > 0
            ? 1
            : 0;

      const sodiumPenalty =
        sodiumLimit > 0
          ? Math.min(
              ingredient.sodium /
                sodiumLimit,
              1
            )
          : ingredient.sodium > 0
            ? 1
            : 0;

      const limitPenalty =
        sugarPenalty * 0.5 +
        sodiumPenalty * 0.5;

      const score =
        nutritionScore * 0.50 +
        mealScore * 0.25 +
        noveltyScore * 0.25 -
        limitPenalty * 0.10;

      return {
        ...ingredient,
        score,
        noveltyScore,
        nutritionScore,
        mealScore,
      };
    })
    .sort((a, b) => b.score - a.score);
}