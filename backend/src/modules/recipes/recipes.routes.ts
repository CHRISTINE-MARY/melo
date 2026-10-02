import { Router } from "express";

import {
  AuthenticatedRequest,
  requireAuth,
} from "../../middleware/auth";

import {
  generateRecipes,
  changeRecipe,
  getSavedSlot,
} from "./recipes.service";

import {
  calculateRecipeNutrition,
} from "./recipe-nutrition.service";

import {
  markRecipeHad,
} from "./recipe-consumption.service";

import { supabaseAdmin } from "../../lib/supabase";

export const recipesRouter =
  Router();

recipesRouter.post(
  "/generate",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const customerId =
        req.user!.id;

      const {
        meal,
        cuisine,
        lowWork = false,
        nonVeg = false,
        craving,
      } = req.body;

      const validMeals = [
        "breakfast",
        "lunch",
        "dinner",
        "snack",
        "dessert",
      ];

      if (
        !validMeals.includes(meal)
      ) {
        return res.status(400).json({
          message:
            "Invalid meal type.",
        });
      }

      const result =
        await generateRecipes({
          customerId,
          meal,
          cuisine,
          lowWork: Boolean(
            lowWork
          ),
          nonVeg: Boolean(
            nonVeg
          ),
          craving,
        });

      return res.json(result);
    } catch (error) {
      console.error(
        "Recipe generation error:",
        error
      );

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to generate recipes",
      });
    }
  }
);

recipesRouter.post(
  "/change",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const customerId =
        req.user!.id;

      const result =
        await changeRecipe({
          customerId,

          meal:
            req.body.meal,

          cuisine:
            req.body.cuisine,

          lowWork:
            Boolean(
              req.body.lowWork
            ),

          nonVeg:
            Boolean(
              req.body.nonVeg
            ),

          craving:
            req.body.craving,

          changedSlot:
            req.body.changedSlot,

          changedRecipe:
            req.body.changedRecipe,

          currentRecipes:
            req.body.currentRecipes,
        });

      return res.json(result);
    } catch (error) {
      console.error(
        "Recipe change error:",
        error
      );

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to change recipe",
      });
    }
  }
);

recipesRouter.post(
  "/save",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const customerId =
        req.user!.id;

      const {
        meal,
        dish,
      } = req.body;

      if (!meal || !dish) {
        return res.status(400).json({
          message:
            "meal and dish are required",
        });
      }

      const slot =
        getSavedSlot(
          meal,
          dish.slot
        );

      const nutrition =
        await calculateRecipeNutrition(
          dish.ingredients
        );

      const { data, error } =
        await supabaseAdmin
          .from("recipes")
          .upsert(
            {
              customer_id:
                customerId,

              name:
                dish.name,

              meal_type:
                meal,

              cuisine:
                dish.cuisine,

              low_effort:
                dish.estimated_minutes <=
                20,

              instructions:
                dish.instructions,

              ingredients:
                dish.ingredients,

              calories:
                nutrition.calories,

              protein_g:
                nutrition.protein_g,

              carbs_g:
                nutrition.carbs_g,

              fat_g:
                nutrition.fat_g,

              fiber_g:
                nutrition.fiber_g,

              added_sugar_g:
                nutrition.added_sugar_g,

              sodium_mg:
                nutrition.sodium_mg,

              is_saved: true,
              is_current: true,

              slot,
            },
            {
              onConflict:
                "customer_id,slot",
            }
          )
          .select()
          .single();

      if (error) {
        console.error(error);

        return res.status(500).json({
          message: error.message,
        });
      }

      return res.status(201).json({
        message: "Recipe saved",
        recipe: data,
      });
    } catch (error) {
      console.error(
        "Save recipe error:",
        error
      );

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to save recipe",
      });
    }
  }
);

recipesRouter.post(
  "/:recipeId/had",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const recipeId = req.params.recipeId;
      const id = Array.isArray(recipeId)
        ? recipeId[0]
        : recipeId;

      if (!id) {
        return res.status(400).json({
          message: "Recipe id is required",
        });
      }

      const result = await markRecipeHad(
        req.user!.id,
        id
      );

      return res.json(result);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to mark recipe";

      console.error(
        "Mark had error:",
        message
      );

      const status =
        message === "Saved recipe not found"
          ? 404
          : 500;

      return res.status(status).json({
        message,
      });
    }
  }
);

recipesRouter.get(
  "/saved",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const customerId =
        req.user!.id;

      const { data, error } =
        await supabaseAdmin
          .from("recipes")
          .select("*")
          .eq(
            "customer_id",
            customerId
          )
          .eq(
            "is_saved",
            true
          )
          .order(
            "meal_type"
          );

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      return res.json({
        recipes: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message:
          "Failed to fetch saved recipes",
      });
    }
  }
);
