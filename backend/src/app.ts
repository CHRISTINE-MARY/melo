import express from "express";
import cors from "cors";
import { frontendUrl } from "./lib/env";

import { authRouter } from "./modules/auth/auth.routes";
import { customersRouter } from "./modules/customers/customers.routes";
import { ingredientsRouter } from "./modules/ingredients/ingredients.routes";
import { pantryRouter } from "./modules/pantry/pantry.routes";
import { recipesRouter } from "./modules/recipes/recipes.routes";
import {nutritionRouter} from "./modules/nutrition/nutrition.routes"
export const app = express();

app.use(
  cors({
    origin: frontendUrl(),
    credentials: true,
  }),
);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
  });
});

app.use("/api/auth", authRouter);
app.use("/api/customers", customersRouter);
app.use("/api/ingredients", ingredientsRouter);
app.use("/api/pantry", pantryRouter);
app.use(
  "/api/nutrition",
  nutritionRouter
);
app.use("/api/recipes", recipesRouter);
