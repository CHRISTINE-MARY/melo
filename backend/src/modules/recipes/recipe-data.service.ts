import { supabaseAdmin } from "../../lib/supabase";
import {
  Nutrients,
  PantryItem,
} from "./recipe.types";

function getTodayDate(): string {
  return new Intl.DateTimeFormat(
    "en-CA",
    {
      timeZone:
        process.env.APP_TIMEZONE ||
        "Asia/Kolkata",
    }
  ).format(new Date());
}

export async function getRecipeData(
  customerId: string
) {
  const today = getTodayDate();

  const [
    customerResult,
    pantryResult,
    nutritionResult,
  ] = await Promise.all([
    supabaseAdmin
      .from("customers")
      .select(`
        id,
        name,
        allergens,
        health_issues,
        diet_preference
      `)
      .eq("id", customerId)
      .single(),

    supabaseAdmin
      .from("customer_ingredients")
      .select(`
        id,
        ingredient_id,
        essential_id,
        is_available,
        usage_count,
        last_used_at,

        ingredient:ingredients (
          id,
          name,
          category,
          food_type,
          breakfast_score,
          lunch_score,
          dinner_score,
          dessert_score,
          snack_score,
          calories,
          protein_g,
          carbs_g,
          fat_g,
          fiber_g,
          added_sugar_g,
          sodium_mg
        ),

        essential:essentials (
          id,
          name,
          category,
          tier,
          calories,
          protein_g,
          carbs_g,
          fat_g,
          fiber_g,
          added_sugar_g,
          sodium_mg
        )
      `)
      .eq("customer_id", customerId)
      .eq("is_available", true),

    supabaseAdmin
      .from("customer_nutrition_daily")
      .select(`
        calories,
        protein_g,
        carbs_g,
        fat_g,
        fiber_g,
        added_sugar_g,
        sodium_mg
      `)
      .eq("customer_id", customerId)
      .eq("date", today)
      .maybeSingle(),
  ]);

  if (customerResult.error) {
    throw customerResult.error;
  }

  if (pantryResult.error) {
    throw pantryResult.error;
  }

  if (nutritionResult.error) {
    throw nutritionResult.error;
  }

  const customer = customerResult.data;

  const todayIntake: Nutrients = {
    calories:
      nutritionResult.data?.calories ?? 0,
    protein:
      nutritionResult.data?.protein_g ?? 0,
    fat:
      nutritionResult.data?.fat_g ?? 0,
    fiber:
      nutritionResult.data?.fiber_g ?? 0,
    addedSugar:
      nutritionResult.data?.added_sugar_g ?? 0,
    sodium:
      nutritionResult.data?.sodium_mg ?? 0,
  };

  const mainIngredients: PantryItem[] = [];
  const essentials: PantryItem[] = [];

  for (const row of pantryResult.data ?? []) {
    if (row.ingredient) {
      const i = row.ingredient as any;

      mainIngredients.push({
        id: i.id,
        source: "ingredient",
        name: i.name,
        category: i.category,
        foodType: i.food_type,

        breakfastScore: i.breakfast_score,
        lunchScore: i.lunch_score,
        dinnerScore: i.dinner_score,
        dessertScore: i.dessert_score,
        snackScore: i.snack_score,

        calories: i.calories,
        protein: i.protein_g,
        carbs: i.carbs_g,
        fat: i.fat_g,
        fiber: i.fiber_g,
        addedSugar: i.added_sugar_g,
        sodium: i.sodium_mg,

        usageCount: row.usage_count,
        lastUsedAt: row.last_used_at,
      });
    }

    if (row.essential) {
      const e = row.essential as any;

      essentials.push({
        id: e.id,
        source: "essential",
        name: e.name,
        category: e.category,

        // Essentials are supporting items.
        foodType: "vegetarian",

        calories: e.calories,
        protein: e.protein_g,
        carbs: e.carbs_g,
        fat: e.fat_g,
        fiber: e.fiber_g,
        addedSugar: e.added_sugar_g,
        sodium: e.sodium_mg,

        usageCount: row.usage_count,
        lastUsedAt: row.last_used_at,
      });
    }
  }

  return {
    customer,
    todayIntake,
    mainIngredients,
    essentials,
    today,
  };
}