import { supabaseAdmin } from "../../lib/supabase";

import {
  MealType,
  DishSlot,
  SavedSlot,
  Nutrients,
  PantryItem,
} from "./recipe.types";

import {
  calculateMealNutrition,
} from "./meal-nutrition";

import {
  rankIngredients,
} from "./recipe-scoring.service";

import {
  getRecipeData,
} from "./recipe-data.service";

import {
  generateRecipesWithLLM,
  changeRecipeWithLLM,
} from "./llm-recipe.service";

import {
  repairDishIngredients,
  validateDish,
} from "./recipe-validation.service";

import {
  calculateRecipeNutrition,
} from "./recipe-nutrition.service";

function isWholeMeal(
  meal: MealType
) {
  return (
    meal === "breakfast" ||
    meal === "lunch" ||
    meal === "dinner"
  );
}

function normalizeDiet(
  diet: string | null | undefined
) {
  return String(diet ?? "")
    .trim()
    .toLowerCase()
    .replace("-", "_");
}

function isAllergenMatch(
  item: PantryItem,
  allergens: unknown[]
) {
  const name =
    item.name.trim().toLowerCase();

  return allergens.some((allergen) => {
    const value =
      String(allergen)
        .trim()
        .toLowerCase();

    return (
      name === value ||
      name.includes(value) ||
      value.includes(name)
    );
  });
}

function getAllowedIngredients(
  mainIngredients: PantryItem[],
  customer: any
) {
  const diet =
    normalizeDiet(
      customer.diet_preference
    );

  return mainIngredients.filter(
    (item) => {
      if (
        diet === "vegetarian" ||
        diet === "veg"
      ) {
        if (
          item.foodType ===
          "non_vegetarian"
        ) {
          return false;
        }
      }

      if (
        isAllergenMatch(
          item,
          customer.allergens ?? []
        )
      ) {
        return false;
      }

      return true;
    }
  );
}

function forceNonVegIntoTop10<T extends PantryItem>(
  sorted: T[],
  top10: T[]
): T[] {
  const hasNonVeg = top10.some(
    (item) =>
      item.foodType ===
      "non_vegetarian"
  );

  if (hasNonVeg) {
    return top10;
  }

  const bestNonVeg =
    sorted.find(
      (item) =>
        item.foodType ===
        "non_vegetarian"
    );

  if (!bestNonVeg) {
    return top10;
  }

  const replacementIndex =
    top10.length - 1;

  return [
    ...top10.slice(0, replacementIndex),
    bestNonVeg,
  ];
}

export async function generateRecipes({
  customerId,
  meal,
  cuisine,
  lowWork,
  nonVeg,
  craving,
}: {
  customerId: string;
  meal: MealType;
  cuisine?: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving?: string;
}) {
  const {
    customer,
    todayIntake,
    mainIngredients,
    essentials,
  } = await getRecipeData(
    customerId
  );

  if (mainIngredients.length < 2) {
    throw new Error(
      "You need at least 2 main ingredients."
    );
  }

  if (essentials.length < 2) {
    throw new Error(
      "You need at least 2 essentials."
    );
  }

  const diet =
    normalizeDiet(
      customer.diet_preference
    );

  if (
    nonVeg &&
    (diet === "vegetarian" ||
      diet === "veg")
  ) {
    throw new Error(
      "A vegetarian profile cannot request a non-vegetarian meal."
    );
  }

  const allowedIngredients =
    getAllowedIngredients(
      mainIngredients,
      customer
    );

  if (allowedIngredients.length < 2) {
    throw new Error(
      "Not enough usable ingredients after dietary restrictions."
    );
  }

  if (nonVeg) {
    const hasNonVeg =
      allowedIngredients.some(
        (item) =>
          item.foodType ===
          "non_vegetarian"
      );

    if (!hasNonVeg) {
      throw new Error(
        "You requested a non-vegetarian dish, but no non-vegetarian ingredient is available."
      );
    }
  }

  const mealNutrition =
    calculateMealNutrition(
      meal,
      todayIntake
    );

  const ranked =
    rankIngredients({
      ingredients:
        allowedIngredients,

      meal,

      mealNeed: {
        calories:
          mealNutrition.mealNeed.calories,

        protein:
          mealNutrition.mealNeed.protein,

        fat:
          mealNutrition.mealNeed.fat,

        fiber:
          mealNutrition.mealNeed.fiber,
      },

      priority:
        mealNutrition.priority,

      addedSugarLimit:
        mealNutrition.limits.addedSugar,

      sodiumLimit:
        mealNutrition.limits.sodium,
    });

  let top10 =
    ranked.slice(0, 10);

  if (nonVeg) {
    top10 =
      forceNonVegIntoTop10(
        ranked,
        top10
      );
  }

  const allowedForValidation = [
    ...allowedIngredients,
    ...essentials,
  ];

  let llmResult: { dishes: ReturnType<typeof repairDishIngredients>[] } | undefined;
  let rejection = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const generated = await generateRecipesWithLLM({
      customer,
      meal,
      cuisine,
      lowWork,
      nonVeg,
      craving,
      todayIntake,
      mealTarget: mealNutrition.mealTarget,
      priority: mealNutrition.priority,
      top10,
      allIngredients: allowedIngredients,
      allEssentials: essentials,
      correction: rejection || undefined,
    });

    const dishes = generated.dishes.map((dish) =>
      repairDishIngredients(dish, allowedForValidation),
    );

    try {
      for (const dish of dishes) {
        validateDish(dish, allowedForValidation);
      }

      if (isWholeMeal(meal)) {
        const slots = dishes.map((dish) => dish.slot);
        if (!slots.includes("main") || !slots.includes("side_1") || !slots.includes("side_2")) {
          throw new Error("LLM did not return main + 2 sides.");
        }
      }

      if (nonVeg) {
        const hasNonVeg = dishes.some((dish) =>
          dish.ingredients.some((recipeIngredient) => {
            const item = allowedForValidation.find(
              (x) => x.id === recipeIngredient.id && x.source === recipeIngredient.source,
            );
            return item?.foodType === "non_vegetarian";
          }),
        );
        if (!hasNonVeg) {
          throw new Error("LLM did not satisfy the non-vegetarian requirement.");
        }
      }

      if (craving) {
        const cravingSatisfied = dishes.some((dish) => dish.matches_craving);
        if (!cravingSatisfied) {
          throw new Error("LLM did not satisfy the requested craving.");
        }
      }

      llmResult = { dishes };
      break;
    } catch (error) {
      rejection = error instanceof Error ? error.message : "Recipe did not match the pantry.";
      if (attempt === 1) throw error;
    }
  }

  if (!llmResult) {
    throw new Error(rejection || "Failed to generate recipes");
  }

  const dishesWithNutrition =
    await Promise.all(
      llmResult.dishes.map(
        async (dish) => {
          const nutrition =
            await calculateRecipeNutrition(
              dish.ingredients
            );

          return {
            ...dish,
            nutrition,
          };
        }
      )
    );

  return {
    meal,
    cuisine: cuisine ?? null,

    top10: top10.map(
      (ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        score: Number(
          ingredient.score.toFixed(4)
        ),
        noveltyScore: Number(
          ingredient.noveltyScore.toFixed(4)
        ),
        nutritionScore: Number(
          ingredient.nutritionScore.toFixed(4)
        ),
        mealScore: Number(
          ingredient.mealScore.toFixed(4)
        ),
        lastUsedAt:
          ingredient.lastUsedAt,
      })
    ),

    nutritionContext: {
      todayIntake,
      mealTarget:
        mealNutrition.mealTarget,
      mealNeed:
        mealNutrition.mealNeed,
      priority:
        mealNutrition.priority,
    },

    dishes: dishesWithNutrition,
  };
}

export async function changeRecipe({
  customerId,
  meal,
  cuisine,
  lowWork,
  nonVeg,
  craving,
  changedSlot,
  changedRecipe,
  currentRecipes,
}: {
  customerId: string;
  meal: MealType;
  cuisine?: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving?: string;
  changedSlot: DishSlot;
  changedRecipe: any;
  currentRecipes: any[];
}) {
  const {
    customer,
    mainIngredients,
    essentials,
  } = await getRecipeData(
    customerId
  );

  const allowedIngredients =
    getAllowedIngredients(
      mainIngredients,
      customer
    );

  const mealNutrition =
    calculateMealNutrition(
      meal,
      {
        calories: 0,
        protein: 0,
        fat: 0,
        fiber: 0,
        addedSugar: 0,
        sodium: 0,
      }
    );

  const ranked =
    rankIngredients({
      ingredients:
        allowedIngredients,

      meal,

      mealNeed: {
        calories:
          mealNutrition.mealNeed.calories,

        protein:
          mealNutrition.mealNeed.protein,

        fat:
          mealNutrition.mealNeed.fat,

        fiber:
          mealNutrition.mealNeed.fiber,
      },

      priority:
        mealNutrition.priority,

      addedSugarLimit:
        mealNutrition.limits.addedSugar,

      sodiumLimit:
        mealNutrition.limits.sodium,
    });

  let top10 =
    ranked.slice(0, 10);

  if (nonVeg) {
    top10 =
      forceNonVegIntoTop10(
        ranked,
        top10
      );
  }

  const otherRecipes =
    currentRecipes.filter(
      (recipe) =>
        recipe.slot !==
        changedSlot
    );

  const allowedForChange = [
    ...allowedIngredients,
    ...essentials,
  ];

  let newDish: ReturnType<typeof repairDishIngredients> | undefined;
  let rejection = "";

  for (let attempt = 0; attempt < 2; attempt++) {
    const generated = await changeRecipeWithLLM({
      customer,
      meal,
      cuisine,
      lowWork,
      nonVeg,
      craving,
      changedSlot,
      changedRecipeName: changedRecipe.name,
      otherRecipes,
      top10,
      allIngredients: allowedIngredients,
      allEssentials: essentials,
      correction: rejection || undefined,
    });

    const repaired = repairDishIngredients(generated, allowedForChange);

    try {
      validateDish(repaired, allowedForChange);
      newDish = repaired;
      break;
    } catch (error) {
      rejection = error instanceof Error ? error.message : "Replacement did not match the pantry.";
      if (attempt === 1) throw error;
    }
  }

  if (!newDish) {
    throw new Error(rejection || "Failed to change recipe");
  }

  const nutrition =
    await calculateRecipeNutrition(
      newDish.ingredients
    );

  const mergedRecipes = [
    ...otherRecipes,
    {
      ...newDish,
      nutrition,
    },
  ];

  return {
    meal,

    top10: top10.map(
      (ingredient) => ({
        id: ingredient.id,
        name: ingredient.name,
        score: Number(
          ingredient.score.toFixed(4)
        ),
        noveltyScore: Number(
          ingredient.noveltyScore.toFixed(4)
        ),
        nutritionScore: Number(
          ingredient.nutritionScore.toFixed(4)
        ),
        mealScore: Number(
          ingredient.mealScore.toFixed(4)
        ),
        lastUsedAt:
          ingredient.lastUsedAt,
      })
    ),

    dishes: mergedRecipes,
  };
}

export function getSavedSlot(
  meal: string,
  dishSlot: string
) {
  if (
    meal === "snack" &&
    dishSlot === "snack"
  ) {
    return "snack";
  }

  if (
    meal === "dessert" &&
    dishSlot === "dessert"
  ) {
    return "dessert";
  }

  const prefix =
    meal as
      | "breakfast"
      | "lunch"
      | "dinner";

  const mapping: Record<
    string,
    string
  > = {
    main: `${prefix}_main`,
    side_1: `${prefix}_side1`,
    side_2: `${prefix}_side2`,
  };

  const slot =
    mapping[dishSlot];

  if (!slot) {
    throw new Error(
      "Invalid recipe slot"
    );
  }

  return slot;
}