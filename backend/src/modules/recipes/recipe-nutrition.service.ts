import { supabaseAdmin } from "../../lib/supabase";

type RecipeIngredient = {
  source: "ingredient" | "essential";
  id: string;
  name: string;
  quantity_g: number;
};

export async function calculateRecipeNutrition(
  ingredients: RecipeIngredient[]
) {
  const ingredientIds = ingredients
    .filter((i) => i.source === "ingredient")
    .map((i) => i.id);

  const essentialIds = ingredients
    .filter((i) => i.source === "essential")
    .map((i) => i.id);

  const [
    ingredientsResult,
    essentialsResult,
  ] = await Promise.all([
    ingredientIds.length
      ? supabaseAdmin
          .from("ingredients")
          .select(`
            id,
            name,
            calories,
            protein_g,
            carbs_g,
            fat_g,
            fiber_g,
            added_sugar_g,
            sodium_mg
          `)
          .in("id", ingredientIds)
      : Promise.resolve({
          data: [],
          error: null,
        }),

    essentialIds.length
      ? supabaseAdmin
          .from("essentials")
          .select(`
            id,
            name,
            calories,
            protein_g,
            carbs_g,
            fat_g,
            fiber_g,
            added_sugar_g,
            sodium_mg
          `)
          .in("id", essentialIds)
      : Promise.resolve({
          data: [],
          error: null,
        }),
  ]);

  if (ingredientsResult.error) {
    throw ingredientsResult.error;
  }

  if (essentialsResult.error) {
    throw essentialsResult.error;
  }

  const nutritionMap = new Map<string, any>();

  for (const item of ingredientsResult.data ?? []) {
    nutritionMap.set(
      `ingredient:${item.id}`,
      item
    );
  }

  for (const item of essentialsResult.data ?? []) {
    nutritionMap.set(
      `essential:${item.id}`,
      item
    );
  }

  const totals = {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fiber_g: 0,
    added_sugar_g: 0,
    sodium_mg: 0,
  };

  for (const recipeIngredient of ingredients) {
    const item = nutritionMap.get(
      `${recipeIngredient.source}:${recipeIngredient.id}`
    );

    if (!item) {
      throw new Error(
        `Nutrition data not found for ${recipeIngredient.name}`
      );
    }

    const multiplier =
      recipeIngredient.quantity_g / 100;

    totals.calories +=
      Number(item.calories) * multiplier;

    totals.protein_g +=
      Number(item.protein_g) * multiplier;

    totals.carbs_g +=
      Number(item.carbs_g) * multiplier;

    totals.fat_g +=
      Number(item.fat_g) * multiplier;

    totals.fiber_g +=
      Number(item.fiber_g) * multiplier;

    totals.added_sugar_g +=
      Number(item.added_sugar_g) * multiplier;

    totals.sodium_mg +=
      Number(item.sodium_mg) * multiplier;
  }

  return {
    calories: Number(
      totals.calories.toFixed(1)
    ),
    protein_g: Number(
      totals.protein_g.toFixed(1)
    ),
    carbs_g: Number(
      totals.carbs_g.toFixed(1)
    ),
    fat_g: Number(
      totals.fat_g.toFixed(1)
    ),
    fiber_g: Number(
      totals.fiber_g.toFixed(1)
    ),
    added_sugar_g: Number(
      totals.added_sugar_g.toFixed(1)
    ),
    sodium_mg: Number(
      totals.sodium_mg.toFixed(1)
    ),
  };
}