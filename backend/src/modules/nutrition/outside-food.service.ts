import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";
import { llm } from "../recipes/llm-recipe.service";
import { supabaseAdmin } from "../../lib/supabase";

const MEALS = ["breakfast", "lunch", "dinner", "snack", "dessert"] as const;

const EstimateSchema = z.object({
  calories: z.number().nonnegative(),
  protein_g: z.number().nonnegative(),
  carbs_g: z.number().nonnegative(),
  fat_g: z.number().nonnegative(),
  fiber_g: z.number().nonnegative(),
  added_sugar_g: z.number().nonnegative(),
  sodium_mg: z.number().nonnegative(),
});

type EstimatedNutrition = z.infer<typeof EstimateSchema>;

function getIndiaDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

function round1(value: number): number {
  return Number(value.toFixed(1));
}

async function estimateNutrition(foodName: string, quantityDescription: string): Promise<EstimatedNutrition> {
  const response = await llm.responses.parse({
    model: process.env.OPENROUTER_MODEL || "openai/gpt-4o",
    instructions:
      "Estimate approximate nutrition for one described portion of food. Return numbers only. This is a rough estimate, not a lab analysis.",
    input: `
Food: ${foodName}
Quantity: ${quantityDescription}

Estimate calories, protein_g, carbs_g, fat_g, fiber_g, added_sugar_g, and sodium_mg for this exact quantity.
Use typical restaurant or packaged values when the food is not homemade.
added_sugar_g is sugar added during preparation, not natural sugar in fruit or milk.
sodium_mg is milligrams of sodium.
`,
    text: {
      format: zodTextFormat(EstimateSchema, "nutrition_estimate"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("Could not estimate nutrition for that food");
  }

  const estimate = response.output_parsed;
  return {
    calories: round1(estimate.calories),
    protein_g: round1(estimate.protein_g),
    carbs_g: round1(estimate.carbs_g),
    fat_g: round1(estimate.fat_g),
    fiber_g: round1(estimate.fiber_g),
    added_sugar_g: round1(estimate.added_sugar_g),
    sodium_mg: round1(estimate.sodium_mg),
  };
}

async function addToToday(customerId: string, nutrition: EstimatedNutrition) {
  const today = getIndiaDate();
  const { data: existingDay, error: dayError } = await supabaseAdmin
    .from("customer_nutrition_daily")
    .select("*")
    .eq("customer_id", customerId)
    .eq("date", today)
    .maybeSingle();

  if (dayError) throw new Error(dayError.message);

  if (!existingDay) {
    const { error } = await supabaseAdmin.from("customer_nutrition_daily").insert({
      customer_id: customerId,
      date: today,
      ...nutrition,
    });
    if (error) throw new Error(error.message);
    return;
  }

  const sum = (current: number, added: number) => Number((Number(current) + added).toFixed(1));
  const { error } = await supabaseAdmin
    .from("customer_nutrition_daily")
    .update({
      calories: sum(existingDay.calories, nutrition.calories),
      protein_g: sum(existingDay.protein_g, nutrition.protein_g),
      carbs_g: sum(existingDay.carbs_g, nutrition.carbs_g),
      fat_g: sum(existingDay.fat_g, nutrition.fat_g),
      fiber_g: sum(existingDay.fiber_g, nutrition.fiber_g),
      added_sugar_g: sum(existingDay.added_sugar_g, nutrition.added_sugar_g),
      sodium_mg: sum(existingDay.sodium_mg, nutrition.sodium_mg),
      updated_at: new Date().toISOString(),
    })
    .eq("id", existingDay.id);

  if (error) throw new Error(error.message);
}

export async function addOutsideFood(
  customerId: string,
  input: { food_name?: string; quantity_description?: string; meal_type?: string },
) {
  const foodName = input.food_name?.trim() ?? "";
  const quantity = input.quantity_description?.trim() ?? "";
  const mealType = input.meal_type?.trim() ?? "";

  if (!foodName || !quantity) {
    throw new Error("Food name and quantity are required");
  }
  if (!MEALS.includes(mealType as (typeof MEALS)[number])) {
    throw new Error("Invalid meal type");
  }

  const nutrition = await estimateNutrition(foodName.slice(0, 200), quantity.slice(0, 120));

  const { data: entry, error } = await supabaseAdmin
    .from("food_entries")
    .insert({
      customer_id: customerId,
      food_name: foodName.slice(0, 200),
      meal_type: mealType,
      quantity_description: quantity.slice(0, 120),
      ...nutrition,
      source: "llm_estimate",
    })
    .select()
    .single();

  if (error) throw new Error(error.message);

  await addToToday(customerId, nutrition);

  return {
    message: "Food added",
    estimated_nutrition: nutrition,
    entry,
  };
}
