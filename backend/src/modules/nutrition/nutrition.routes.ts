import { Router } from "express";

import {
  AuthenticatedRequest,
  requireAuth,
} from "../../middleware/auth";

import {
  getTodayNutrition,
  getWeeklyNutrition,
} from "./nutrition-analysis.service";

import { addOutsideFood } from "./outside-food.service";

export const nutritionRouter =
  Router();

  nutritionRouter.get(
  "/today",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const result =
        await getTodayNutrition(
          req.user!.id
        );

      return res.json(result);
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to get today's nutrition",
      });
    }
  }
);

nutritionRouter.post(
  "/food",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const result = await addOutsideFood(
        req.user!.id,
        req.body
      );

      return res.status(201).json(result);
    } catch (error) {
      console.error(error);

      const message =
        error instanceof Error
          ? error.message
          : "Failed to add food";

      const status =
        message === "Food name and quantity are required" ||
        message === "Invalid meal type"
          ? 400
          : 500;

      return res.status(status).json({
        message,
      });
    }
  }
);

nutritionRouter.get(
  "/week",
  requireAuth,
  async (
    req: AuthenticatedRequest,
    res
  ) => {
    try {
      const result =
        await getWeeklyNutrition(
          req.user!.id
        );

      return res.json(result);
    } catch (error) {
      console.error(error);

      return res.status(500).json({
        message:
          error instanceof Error
            ? error.message
            : "Failed to get weekly nutrition",
      });
    }
  }
);