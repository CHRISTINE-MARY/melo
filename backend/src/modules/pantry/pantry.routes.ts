import { Router } from "express";
import {
  AuthenticatedRequest,
  requireAuth,
} from "../../middleware/auth";
import { supabaseAdmin } from "../../lib/supabase";

export const pantryRouter = Router();


pantryRouter.get(
  "/",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const customerId = req.user!.id;

      const { data, error } = await supabaseAdmin
        .from("customer_ingredients")
        .select(`
          id,
          is_available,
          usage_count,
          last_used_at,
          ingredient:ingredients (
            id,
            name,
            category
          ),
          essential:essentials (
            id,
            name,
            category,
            tier
          )
        `)
        .eq("customer_id", customerId)
        .eq("is_available", true);

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      return res.json({
        items: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to fetch pantry",
      });
    }
  }
);
/**
 * Add or restore a normal ingredient.
 */
pantryRouter.post(
  "/ingredients",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const customerId = req.user!.id;
      const { ingredient_id } = req.body;

      if (!ingredient_id) {
        return res.status(400).json({
          message: "ingredient_id is required",
        });
      }

      // Check whether the row already exists.
      const { data: existing, error: findError } =
        await supabaseAdmin
          .from("customer_ingredients")
          .select("id")
          .eq("customer_id", customerId)
          .eq("ingredient_id", ingredient_id)
          .maybeSingle();

      if (findError) {
        return res.status(500).json({
          message: findError.message,
        });
      }

      // Existing row -> restore it.
      if (existing) {
        const { data, error } = await supabaseAdmin
          .from("customer_ingredients")
          .update({
            is_available: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) {
          return res.status(500).json({
            message: error.message,
          });
        }

        return res.json({
          message: "Ingredient restored",
          item: data,
        });
      }

      // New row.
      const { data, error } = await supabaseAdmin
        .from("customer_ingredients")
        .insert({
          customer_id: customerId,
          ingredient_id,
          is_available: true,
          usage_count: 0,
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      return res.status(201).json({
        message: "Ingredient added",
        item: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to add ingredient",
      });
    }
  }
);

pantryRouter.delete(
  "/ingredients/:ingredientId",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const customerId = req.user!.id;
      const { ingredientId } = req.params;

      const { data, error } = await supabaseAdmin
        .from("customer_ingredients")
        .update({
          is_available: false,
          updated_at: new Date().toISOString(),
        })
        .eq("customer_id", customerId)
        .eq("ingredient_id", ingredientId)
        .select()
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      if (!data) {
        return res.status(404).json({
          message: "Ingredient not found in pantry",
        });
      }

      return res.json({
        message: "Ingredient removed",
        item: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to remove ingredient",
      });
    }
  }
);

pantryRouter.post(
  "/essentials",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const customerId = req.user!.id;
      const { essential_id } = req.body;

      if (!essential_id) {
        return res.status(400).json({
          message: "essential_id is required",
        });
      }

      const { data: existing, error: findError } =
        await supabaseAdmin
          .from("customer_ingredients")
          .select("id")
          .eq("customer_id", customerId)
          .eq("essential_id", essential_id)
          .maybeSingle();

      if (findError) {
        return res.status(500).json({
          message: findError.message,
        });
      }

      if (existing) {
        const { data, error } = await supabaseAdmin
          .from("customer_ingredients")
          .update({
            is_available: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id)
          .select()
          .single();

        if (error) {
          return res.status(500).json({
            message: error.message,
          });
        }

        return res.json({
          message: "Essential restored",
          item: data,
        });
      }

      const { data, error } = await supabaseAdmin
        .from("customer_ingredients")
        .insert({
          customer_id: customerId,
          essential_id,
          is_available: true,
          usage_count: 0,
        })
        .select()
        .single();

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      return res.status(201).json({
        message: "Essential added",
        item: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to add essential",
      });
    }
  }
);

pantryRouter.delete(
  "/essentials/:essentialId",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const customerId = req.user!.id;
      const { essentialId } = req.params;

      const { data, error } = await supabaseAdmin
        .from("customer_ingredients")
        .update({
          is_available: false,
          updated_at: new Date().toISOString(),
        })
        .eq("customer_id", customerId)
        .eq("essential_id", essentialId)
        .select()
        .maybeSingle();

      if (error) {
        return res.status(500).json({
          message: error.message,
        });
      }

      if (!data) {
        return res.status(404).json({
          message: "Essential not found",
        });
      }

      return res.json({
        message: "Essential removed",
        item: data,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to remove essential",
      });
    }
  }
);