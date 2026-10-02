import { Router } from "express";
import { requireAuth } from "../../middleware/auth";
import { supabaseAdmin } from "../../lib/supabase";

export const ingredientsRouter = Router();

const INGREDIENT_COLUMNS =
  "id, name, category, food_type, calories, protein_g, carbs_g, fat_g, fiber_g, added_sugar_g, sodium_mg";

const ESSENTIAL_COLUMNS =
  "id, name, category, tier, food_type, calories, protein_g, carbs_g, fat_g, fiber_g, added_sugar_g, sodium_mg";

function searchTerm(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.trim().replace(/[%_]/g, "").slice(0, 80);
}

ingredientsRouter.get("/essentials", requireAuth, async (req, res) => {
  try {
    const term = searchTerm(req.query.search);
    let query = supabaseAdmin
      .from("essentials")
      .select(ESSENTIAL_COLUMNS)
      .order("name")
      .limit(50);

    if (term) query = query.ilike("name", `%${term}%`);

    const { data, error } = await query;
    if (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to search essentials" });
    }

    return res.json({ essentials: data ?? [] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to search essentials" });
  }
});

ingredientsRouter.get("/", requireAuth, async (req, res) => {
  try {
    const term = searchTerm(req.query.search);
    let query = supabaseAdmin
      .from("ingredients")
      .select(INGREDIENT_COLUMNS)
      .order("name")
      .limit(50);

    if (term) query = query.ilike("name", `%${term}%`);

    const { data, error } = await query;
    if (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to search ingredients" });
    }

    return res.json({ ingredients: data ?? [] });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Failed to search ingredients" });
  }
});
