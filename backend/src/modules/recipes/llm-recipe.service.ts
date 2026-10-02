import OpenAI from "openai";
import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";

import { MealType, Nutrients, PantryItem } from "./recipe.types";

export const llm = new OpenAI({
  apiKey: process.env.OPENROUTER_API_KEY,
  baseURL: "https://openrouter.ai/api/v1",

  defaultHeaders: {
    "HTTP-Referer": process.env.APP_URL ?? "http://localhost:3000",

    "X-OpenRouter-Title": process.env.APP_NAME ?? "Food Recommendation App",
  },
});

const DishSchema = z.object({
  slot: z.enum(["main", "side_1", "side_2", "snack", "dessert"]),

  name: z.string(),

  cuisine: z.string(),

  estimated_minutes: z.number().int().positive(),

  matches_craving: z.boolean(),

  contains_non_veg: z.boolean(),

  ingredients: z
    .array(
      z.object({
        source: z.enum(["ingredient", "essential"]),

        id: z.string().uuid(),

        name: z.string(),

        // MUST be grams because your
        // nutrition database is per 100g.
        quantity_g: z.number().positive().max(1000),
      }),
    )
    .min(1),

  instructions: z.string(),
});

const RecipeGenerationSchema = z.object({
  dishes: z.array(DishSchema),
});

const RecipeChangeSchema = z.object({
  dish: DishSchema,
});

type GeneratedDish = z.infer<typeof DishSchema>;

function formatPantry(items: PantryItem[]) {
  return items.map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    food_type: item.foodType,
  }));
}

export async function generateRecipesWithLLM({
  customer,
  meal,
  cuisine,
  lowWork,
  nonVeg,
  craving,
  todayIntake,
  mealTarget,
  priority,
  top10,
  allIngredients,
  allEssentials,
  correction,
}: {
  customer: any;
  meal: MealType;
  cuisine?: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving?: string;
  todayIntake: Nutrients;
  mealTarget: Nutrients;
  priority: string[];
  top10: PantryItem[];
  allIngredients: PantryItem[];
  allEssentials: PantryItem[];
  correction?: string;
}) {
  const wholeMeal =
    meal === "breakfast" || meal === "lunch" || meal === "dinner";

  const expectedSlots = wholeMeal ? ["main", "side_1", "side_2"] : [meal];

  const prompt = `
You are the recipe generation engine for a pantry-aware meal app.

MEAL:
${meal}

CUISINE:
${cuisine || "any cuisine"}

LOW WORK:
${lowWork}

MUST INCLUDE NON-VEG:
${nonVeg}

CRAVING:
${craving || "none"}

CUSTOMER DIET:
${customer.diet_preference}

CUSTOMER ALLERGIES:
${JSON.stringify(customer.allergens ?? [])}

CUSTOMER HEALTH CONDITIONS:
${JSON.stringify(customer.health_issues ?? [])}

TODAY'S NUTRITION:
${JSON.stringify(todayIntake)}

IDEAL NUTRITION FOR THIS MEAL:
${JSON.stringify(mealTarget)}

NUTRIENT PRIORITY:
${JSON.stringify(priority)}

TOP 10 PRIORITY INGREDIENTS:
${JSON.stringify(formatPantry(top10), null, 2)}

ALL AVAILABLE MAIN INGREDIENTS:
${JSON.stringify(formatPantry(allIngredients), null, 2)}

ALL AVAILABLE ESSENTIALS:
${JSON.stringify(formatPantry(allEssentials), null, 2)}

EXPECTED SLOTS:
${JSON.stringify(expectedSlots)}

RULES:

1. You may ONLY use ingredients whose IDs appear
   in ALL AVAILABLE MAIN INGREDIENTS or
   ALL AVAILABLE ESSENTIALS.

2. Never invent an ingredient.

3. Never add a missing ingredient just because
   it is conventional for the cuisine.

4. Every ingredient object must use the exact
   ID and source from the available lists.

5. quantity_g is the amount used for ONE serving.

6. The MAIN dish must use at least one ingredient
   from TOP 10 PRIORITY INGREDIENTS.

7. Prioritize the TOP 10 ingredients, but you are
   allowed to use other available ingredients.

8. ${
    wholeMeal
      ? "Create exactly 3 dishes: 1 main, side_1 and side_2."
      : `Create exactly 1 ${meal} dish.`
  }

SLOT ROLES:
${
  wholeMeal
    ? `The meal is one plate from one cuisine, not three unrelated dishes.

main MUST be the main course: the substantial dish a restaurant of this cuisine would serve as the entree. It carries most of the meal. Examples of a valid main: curry, biryani, pulao, dal when it is the center of the meal, stew, roast, grilled protein with its sauce, pasta, risotto, noodle plate, rice-and-protein plate, dosa or idli meal, tacos, or a composed regional plate.

main MUST NOT be a starter, appetizer, snack, soup-as-first-course, salad, bread, plain rice, papad, pickle, chutney, raita, dip, pakora, samosa, spring roll, bruschetta, fries, or any small accompaniment. Do not rename one of those and place it in the main slot.

side_1 and side_2 MUST be accompaniments that belong next to that main in this cuisine: bread, rice, a simple vegetable, raita, salad, dal when the main is already a curry or biryani, chutney, or a small sabzi. A side must not be a second main course, and it must not be a starter pretending to be a side.`
    : `This single dish is a ${meal}. It must be a dish that this cuisine actually serves as a ${meal}, not a starter or a side dish relabeled as one.`
}

CUISINE AUTHENTICITY:
The requested cuisine is ${cuisine || "one cuisine you choose and use for every dish"}.
Every dish name, method, and flavor combination must be a real dish people from that cuisine would recognize.
Do not return a generic fry, stir-fry, salad, or fusion and attach the cuisine name to it.
Use that cuisine's usual meal structure. Indian mains are curries, rice meals, or tiffin dishes, with bread, rice, raita, or poriyal as sides. Italian mains are pasta, risotto, or a secondi, not an antipasto. Chinese and Thai mains are noodle, rice, or sauced plates, not dumplings or a lone soup. Apply the same standard to every other cuisine.
If a canonical ingredient is missing, choose a different authentic dish of that same cuisine that the pantry can make. Do not invent ingredients, and do not invent a new dish.
Set the cuisine field of every dish to ${cuisine ? `"${cuisine}"` : "the one cuisine you chose"}.

9. ${
    nonVeg
      ? "At least one dish MUST contain a non-vegetarian ingredient."
      : "Do not force a non-vegetarian dish unless the customer diet allows it and it makes sense."
  }

10. ${
    craving
      ? wholeMeal
        ? "At least one dish MUST clearly satisfy the craving."
        : "The only dish MUST satisfy the craving."
      : "There is no specific craving."
  }

11. If LOW WORK is true, prefer simple preparation,
    fewer steps and approximately 20 minutes or less.

12. Never use an ingredient that conflicts with the
    customer's declared allergies.

13. Respect the customer's dietary preference.

14. Do not provide medical claims or medical advice.
    Treat declared health conditions as dietary
    constraints provided by the customer.

15. Return practical quantities in grams.

16. Return clear cooking instructions.

Return only the requested structured recipe data.
${
  correction
    ? `\nPREVIOUS ATTEMPT WAS REJECTED:\n${correction}\nGenerate again using only ingredient ids from the lists above.\n`
    : ""
}
`;

  const response = await llm.responses.parse({
    model: process.env.OPENROUTER_MODEL || "openai/gpt-4o" || "gpt-5.5",

    instructions:
      "Generate pantry-valid recipes. The main slot must be a real main course of the requested cuisine, never a starter or side. Side slots must be accompaniments. Keep every dish authentic to that cuisine.",

    input: prompt,

    text: {
      format: zodTextFormat(RecipeGenerationSchema, "recipe_generation"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("LLM returned no structured recipe output");
  }

  return response.output_parsed;
}

export async function changeRecipeWithLLM({
  customer,
  meal,
  cuisine,
  lowWork,
  nonVeg,
  craving,
  changedSlot,
  changedRecipeName,
  otherRecipes,
  top10,
  allIngredients,
  allEssentials,
  correction,
}: {
  customer: any;
  meal: MealType;
  cuisine?: string;
  lowWork: boolean;
  nonVeg: boolean;
  craving?: string;
  correction?: string;
  changedSlot: string;
  changedRecipeName: string;
  otherRecipes: GeneratedDish[];
  top10: PantryItem[];
  allIngredients: PantryItem[];
  allEssentials: PantryItem[];
}) {
  const otherNames = otherRecipes.map((recipe) => recipe.name);

  const cravingAlreadySatisfied = otherRecipes.some(
    (recipe) => recipe.matches_craving,
  );

  const nonVegAlreadySatisfied = otherRecipes.some(
    (recipe) => recipe.contains_non_veg,
  );

  const prompt = `
You are replacing ONE dish in an already generated meal.

MEAL:
${meal}

DISH TO CHANGE:
${changedSlot}

CURRENT DISH NAME:
${changedRecipeName}

DO NOT GENERATE:
${JSON.stringify([changedRecipeName, ...otherNames])}

OTHER EXISTING DISHES:
${JSON.stringify(otherRecipes, null, 2)}

CUISINE:
${cuisine || "any cuisine"}

LOW WORK:
${lowWork}

MUST INCLUDE NON-VEG:
${nonVeg}

NON-VEG ALREADY PROVIDED BY OTHER DISHES:
${nonVegAlreadySatisfied}

CRAVING:
${craving || "none"}

CRAVING ALREADY PROVIDED BY OTHER DISHES:
${cravingAlreadySatisfied}

CUSTOMER DIET:
${customer.diet_preference}

CUSTOMER ALLERGIES:
${JSON.stringify(customer.allergens ?? [])}

CUSTOMER HEALTH CONDITIONS:
${JSON.stringify(customer.health_issues ?? [])}

TOP 10 PRIORITY INGREDIENTS:
${JSON.stringify(formatPantry(top10), null, 2)}

ALL AVAILABLE MAIN INGREDIENTS:
${JSON.stringify(formatPantry(allIngredients), null, 2)}

ALL AVAILABLE ESSENTIALS:
${JSON.stringify(formatPantry(allEssentials), null, 2)}

RULES:

1. Return exactly ONE replacement dish.

2. The replacement must use slot:
${changedSlot}

The slot role is strict.
If the slot is main, return the main course of this cuisine: a curry, rice meal, stew, pasta, noodle plate, roast, or the regional centerpiece. Never return a starter, appetizer, snack, soup, salad, bread, plain rice, papad, pickle, chutney, raita, dip, or other accompaniment in the main slot.
If the slot is side_1 or side_2, return only an accompaniment that belongs beside the existing main. Do not return a second main course or a starter.
The dish must be a real, recognizable recipe of ${cuisine || "one coherent cuisine"}, using that cuisine's usual ingredients and method. Do not rename a generic dish with the cuisine. If a canonical ingredient is missing, pick another authentic dish of that cuisine that the pantry can make.

3. Do not repeat any recipe name already listed.

4. Use ONLY ingredient IDs from the supplied
   available ingredient or essential lists.

5. Never invent missing ingredients.

6. Prefer the TOP 10 priority ingredients.

7. If the craving is not already satisfied by
   another dish, this replacement MUST satisfy it.

8. If the non-veg requirement is not already
   satisfied by another dish and non-veg is required,
   this replacement MUST contain a non-vegetarian ingredient.

9. Respect allergies and dietary preference.

10. If low-work is enabled, keep it simple.

11. quantity_g must be in grams per serving.

12. Return cooking instructions.

Return only the replacement dish.
${
  correction
    ? `\nPREVIOUS ATTEMPT WAS REJECTED:\n${correction}\nGenerate again using only ingredient ids from the lists above.\n`
    : ""
}
`;

  const response = await llm.responses.parse({
    model: process.env.OPENROUTER_MODEL || "openai/gpt-4o" || "gpt-5.5",

    instructions:
      "Replace one dish. If the slot is main, return a real main course of the requested cuisine, never a starter or side. If the slot is a side, return an accompaniment, not another main. Keep it authentic to that cuisine.",

    input: prompt,

    text: {
      format: zodTextFormat(RecipeChangeSchema, "recipe_change"),
    },
  });

  if (!response.output_parsed) {
    throw new Error("LLM returned no replacement recipe");
  }

  return response.output_parsed.dish;
}
