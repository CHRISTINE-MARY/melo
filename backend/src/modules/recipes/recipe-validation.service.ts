import {
  PantryItem,
} from "./recipe.types";

type Dish = {
  slot: string;
  name: string;
  cuisine: string;
  estimated_minutes: number;
  matches_craving: boolean;
  contains_non_veg: boolean;
  ingredients: Array<{
    source: "ingredient" | "essential";
    id: string;
    name: string;
    quantity_g: number;
  }>;
  instructions: string;
};

function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

/** Keep a model ingredient when its id is wrong but its name matches exactly one pantry item. */
export function repairDishIngredients<T extends Dish>(
  dish: T,
  allowedItems: PantryItem[],
): T {
  const byKey = new Map(
    allowedItems.map((item) => [`${item.source}:${item.id}`, item]),
  );
  const byName = new Map<string, PantryItem[]>();
  for (const item of allowedItems) {
    const key = normalizeName(item.name);
    const matches = byName.get(key) ?? [];
    matches.push(item);
    byName.set(key, matches);
  }

  return {
    ...dish,
    ingredients: dish.ingredients.map((ingredient) => {
      const exact = byKey.get(`${ingredient.source}:${ingredient.id}`);
      if (exact) {
        return { ...ingredient, id: exact.id, source: exact.source, name: exact.name };
      }
      const named = byName.get(normalizeName(ingredient.name)) ?? [];
      if (named.length === 1) {
        const item = named[0];
        return { ...ingredient, id: item.id, source: item.source, name: item.name };
      }
      return ingredient;
    }),
  };
}

export function validateDish(
  dish: Dish,
  allowedItems: PantryItem[]
) {
  const allowedMap = new Map(
    allowedItems.map((item) => [
      `${item.source}:${item.id}`,
      item,
    ])
  );

  for (const recipeIngredient of dish.ingredients) {
    const key =
      `${recipeIngredient.source}:${recipeIngredient.id}`;

    const item = allowedMap.get(key);

    if (!item) {
      throw new Error(
        `Recipe "${dish.name}" used unavailable ingredient: ${recipeIngredient.name}`
      );
    }

    if (
      recipeIngredient.quantity_g <= 0 ||
      recipeIngredient.quantity_g > 1000
    ) {
      throw new Error(
        `Invalid quantity for ${recipeIngredient.name}`
      );
    }

    if (
      item.name.trim().toLowerCase() !==
      recipeIngredient.name.trim().toLowerCase()
    ) {
      throw new Error(
        `Ingredient name mismatch for ${recipeIngredient.id}`
      );
    }
  }

  return true;
}