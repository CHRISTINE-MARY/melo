import { supabaseAdmin } from "../../lib/supabase";

type RecipeIngredient = {
  source: "ingredient" | "essential";
  id: string;
  name: string;
  quantity_g: number;
};

function getIndiaDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
  }).format(new Date());
}

export async function markRecipeHad(
  customerId: string,
  recipeId: string
) {
  // --------------------------------------------------
  // 1. Fetch the saved recipe
  // --------------------------------------------------

  const { data: recipe, error: recipeError } =
    await supabaseAdmin
      .from("recipes")
      .select(`
        id,
        name,
        customer_id,
        is_saved,
        hadthis,
        ingredients
      `)
      .eq("id", recipeId)
      .eq("customer_id", customerId)
      .eq("is_saved", true)
      .single();

  if (recipeError || !recipe) {
    throw new Error(
      "Saved recipe not found"
    );
  }

  // --------------------------------------------------
  // 2. Read ingredient quantities from recipe
  // --------------------------------------------------

  const marking = recipe.hadthis !== true;
  const direction = marking ? 1 : -1;

  const recipeIngredients =
    recipe.ingredients as RecipeIngredient[];

  if (
    !Array.isArray(recipeIngredients) ||
    recipeIngredients.length === 0
  ) {
    throw new Error(
      "Recipe has no ingredients"
    );
  }

  // --------------------------------------------------
  // 3. Separate ingredient / essential IDs
  // --------------------------------------------------

  const ingredientIds = [
    ...new Set(
      recipeIngredients
        .filter(
          item =>
            item.source === "ingredient"
        )
        .map(item => item.id)
    ),
  ];

  const essentialIds = [
    ...new Set(
      recipeIngredients
        .filter(
          item =>
            item.source === "essential"
        )
        .map(item => item.id)
    ),
  ];

  // --------------------------------------------------
  // 4. Fetch nutrition data in parallel
  // --------------------------------------------------

  const [
    ingredientResult,
    essentialResult,
  ] = await Promise.all([
    ingredientIds.length
      ? supabaseAdmin
          .from("ingredients")
          .select(`
            id,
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

  if (ingredientResult.error) {
    throw new Error(
      ingredientResult.error.message
    );
  }

  if (essentialResult.error) {
    throw new Error(
      essentialResult.error.message
    );
  }

  // --------------------------------------------------
  // 5. Create lookup map
  // --------------------------------------------------

  const nutritionMap = new Map<
    string,
    {
      calories: number;
      protein_g: number;
      carbs_g: number;
      fat_g: number;
      fiber_g: number;
      added_sugar_g: number;
      sodium_mg: number;
    }
  >();

  for (const item of ingredientResult.data ?? []) {
    nutritionMap.set(
      `ingredient:${item.id}`,
      {
        calories: Number(item.calories),
        protein_g: Number(item.protein_g),
        carbs_g: Number(item.carbs_g),
        fat_g: Number(item.fat_g),
        fiber_g: Number(item.fiber_g),
        added_sugar_g: Number(item.added_sugar_g),
        sodium_mg: Number(item.sodium_mg),
      }
    );
  }

  for (const item of essentialResult.data ?? []) {
    nutritionMap.set(
      `essential:${item.id}`,
      {
        calories: Number(item.calories),
        protein_g: Number(item.protein_g),
        carbs_g: Number(item.carbs_g),
        fat_g: Number(item.fat_g),
        fiber_g: Number(item.fiber_g),
        added_sugar_g: Number(item.added_sugar_g),
        sodium_mg: Number(item.sodium_mg),
      }
    );
  }

  // --------------------------------------------------
  // 6. Calculate nutrition using recipe quantities
  // --------------------------------------------------

  const total = {
    calories: 0,
    protein_g: 0,
    carbs_g: 0,
    fat_g: 0,
    fiber_g: 0,
    added_sugar_g: 0,
    sodium_mg: 0,
  };

  for (const item of recipeIngredients) {
    const nutrition =
      nutritionMap.get(
        `${item.source}:${item.id}`
      );

    if (!nutrition) {
      throw new Error(
        `Nutrition data missing for ${item.name}`
      );
    }

    const quantity = Number(
      item.quantity_g
    );

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      throw new Error(
        `Invalid quantity for ${item.name}`
      );
    }

    // Nutrition values are per 100g
    const multiplier = quantity / 100;

    total.calories +=
      nutrition.calories * multiplier;

    total.protein_g +=
      nutrition.protein_g * multiplier;

    total.carbs_g +=
      nutrition.carbs_g * multiplier;

    total.fat_g +=
      nutrition.fat_g * multiplier;

    total.fiber_g +=
      nutrition.fiber_g * multiplier;

    total.added_sugar_g +=
      nutrition.added_sugar_g * multiplier;

    total.sodium_mg +=
      nutrition.sodium_mg * multiplier;
  }

  const nutrition = {
    calories: Number(
      total.calories.toFixed(1)
    ),
    protein_g: Number(
      total.protein_g.toFixed(1)
    ),
    carbs_g: Number(
      total.carbs_g.toFixed(1)
    ),
    fat_g: Number(
      total.fat_g.toFixed(1)
    ),
    fiber_g: Number(
      total.fiber_g.toFixed(1)
    ),
    added_sugar_g: Number(
      total.added_sugar_g.toFixed(1)
    ),
    sodium_mg: Number(
      total.sodium_mg.toFixed(1)
    ),
  };

  // --------------------------------------------------
  // 7. Add to today's nutrition
  // --------------------------------------------------

  const today = getIndiaDate();

  const { data: existingDay, error: dayError } =
    await supabaseAdmin
      .from("customer_nutrition_daily")
      .select("*")
      .eq("customer_id", customerId)
      .eq("date", today)
      .maybeSingle();

  if (dayError) {
    throw new Error(dayError.message);
  }

  const adjusted = {
    calories: nutrition.calories * direction,
    protein_g: nutrition.protein_g * direction,
    carbs_g: nutrition.carbs_g * direction,
    fat_g: nutrition.fat_g * direction,
    fiber_g: nutrition.fiber_g * direction,
    added_sugar_g: nutrition.added_sugar_g * direction,
    sodium_mg: nutrition.sodium_mg * direction,
  };

  const clamp = (value: number) => Number(Math.max(0, value).toFixed(1));

  if (!existingDay) {
    if (marking) {
      const { error } =
        await supabaseAdmin
          .from("customer_nutrition_daily")
          .insert({
            customer_id: customerId,
            date: today,
            ...nutrition,
          });

      if (error) {
        throw new Error(error.message);
      }
    }
  } else {
    const { error } =
      await supabaseAdmin
        .from("customer_nutrition_daily")
        .update({
          calories: clamp(
            Number(existingDay.calories) + adjusted.calories
          ),
          protein_g: clamp(
            Number(existingDay.protein_g) + adjusted.protein_g
          ),
          carbs_g: clamp(
            Number(existingDay.carbs_g) + adjusted.carbs_g
          ),
          fat_g: clamp(
            Number(existingDay.fat_g) + adjusted.fat_g
          ),
          fiber_g: clamp(
            Number(existingDay.fiber_g) + adjusted.fiber_g
          ),
          added_sugar_g: clamp(
            Number(existingDay.added_sugar_g) + adjusted.added_sugar_g
          ),
          sodium_mg: clamp(
            Number(existingDay.sodium_mg) + adjusted.sodium_mg
          ),
          updated_at: new Date().toISOString(),
        })
        .eq("id", existingDay.id);

    if (error) {
      throw new Error(error.message);
    }
  }

  const { error: hadError } = await supabaseAdmin
    .from("recipes")
    .update({ hadthis: marking })
    .eq("id", recipe.id)
    .eq("customer_id", customerId);

  if (hadError) {
    throw new Error(hadError.message);
  }

  return {
    recipe_id: recipe.id,
    recipe_name: recipe.name,
    hadthis: marking,
    nutrition_added: nutrition,
    date: today,
  };
}