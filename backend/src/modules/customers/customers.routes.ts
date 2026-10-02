import { Router } from "express";
import {
  AuthenticatedRequest,
  requireAuth,
} from "../../middleware/auth";
import { supabaseAdmin } from "../../lib/supabase";

export const customersRouter = Router();

customersRouter.post(
  "/profile",
  requireAuth,
  async (req: AuthenticatedRequest, res) => {
    try {
      const userId = req.user!.id;

      const {
        name,
        age,
        weight_kg,
        allergens,
        health_issues,
        diet_preference,
      } = req.body;

      if (!name || !diet_preference) {
        return res.status(400).json({
          message: "Name and diet preference are required",
        });
      }

      const { data: customer, error } = await supabaseAdmin
        .from("customers")
        .insert({
          id: userId,
          name,
          email: req.user!.email,
          age,
          weight_kg,
          allergens: allergens ?? [],
          health_issues: health_issues ?? [],
          diet_preference,
        })
        .select()
        .single();

      if (error) {
        console.error(error);

        return res.status(400).json({
          message: error.message,
        });
      }

      return res.status(201).json({
        message: "Customer profile created",
        customer,
      });
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message: "Failed to create customer profile",
      });
    }
  }
);