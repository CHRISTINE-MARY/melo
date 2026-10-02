import {
  MealType,
  Nutrients,
} from "./recipe.types";

export const DAILY_TARGETS: Nutrients = {
  calories: 2000,
  protein: 60,
  fat: 65,
  fiber: 25,
  addedSugar: 25,
  sodium: 2300,
};

export const MEAL_SHARE: Record<MealType, number> = {
  breakfast: 0.25,
  lunch: 0.35,
  dinner: 0.30,
  snack: 0.05,
  dessert: 0.05,
};

export function calculateMealNutrition(
  meal: MealType,
  todayIntake: Nutrients
) {
  const target = DAILY_TARGETS;
  const share = MEAL_SHARE[meal];

  const remaining: Nutrients = {
    calories: Math.max(
      0,
      target.calories - todayIntake.calories
    ),
    protein: Math.max(
      0,
      target.protein - todayIntake.protein
    ),
    fat: Math.max(
      0,
      target.fat - todayIntake.fat
    ),
    fiber: Math.max(
      0,
      target.fiber - todayIntake.fiber
    ),
    addedSugar: Math.max(
      0,
      target.addedSugar - todayIntake.addedSugar
    ),
    sodium: Math.max(
      0,
      target.sodium - todayIntake.sodium
    ),
  };

  const mealTarget: Nutrients = {
    calories: target.calories * share,
    protein: target.protein * share,
    fat: target.fat * share,
    fiber: target.fiber * share,
    addedSugar: target.addedSugar * share,
    sodium: target.sodium * share,
  };

  const mealNeed: Nutrients = {
    calories: Math.min(
      mealTarget.calories,
      remaining.calories
    ),
    protein: Math.min(
      mealTarget.protein,
      remaining.protein
    ),
    fat: Math.min(
      mealTarget.fat,
      remaining.fat
    ),
    fiber: Math.min(
      mealTarget.fiber,
      remaining.fiber
    ),
    addedSugar: Math.min(
      mealTarget.addedSugar,
      remaining.addedSugar
    ),
    sodium: Math.min(
      mealTarget.sodium,
      remaining.sodium
    ),
  };

  const deficiency = {
    calories:
      remaining.calories / target.calories,

    protein:
      remaining.protein / target.protein,

    fat:
      remaining.fat / target.fat,

    fiber:
      remaining.fiber / target.fiber,
  };

  const priorityValues = {
    protein: deficiency.protein * 1.0,
    fiber: deficiency.fiber * 0.9,
    calories: deficiency.calories * 0.8,
    fat: deficiency.fat * 0.6,
  };

  const priority = Object.entries(priorityValues)
    .sort((a, b) => b[1] - a[1])
    .map(([nutrient]) => nutrient);

  return {
    meal,
    todayIntake,
    remaining,
    mealTarget,
    mealNeed,
    priority,
    priorityValues,

    limits: {
      addedSugar: remaining.addedSugar,
      sodium: remaining.sodium,
    },
  };
}