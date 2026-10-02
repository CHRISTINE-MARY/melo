import type {
  ChangeRecipeRequest,
  ChangeRecipeResponse,
  Essential,
  GenerateRecipesResponse,
  Ingredient,
  MarkHadResponse,
  MeResponse,
  OutsideFoodRequest,
  OutsideFoodResponse,
  PantryResponse,
  ProfileInput,
  ProfileResponse,
  RecipeFilters,
  SaveRecipeRequest,
  SaveRecipeResponse,
  SavedRecipe,
  TodayNutrition,
  WeeklyNutrition,
} from "@/types/api";
import { authClient } from "./auth";
import { API_URL, USE_MOCK_API } from "./config";

export { API_URL };

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type Method = "GET" | "POST" | "PATCH" | "DELETE";

/** Called when the session can't be recovered after a 401. Wired up by AuthProvider. */
let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function send(method: Method, path: string, body?: unknown) {
  if (USE_MOCK_API) {
    const { mockFetch } = await import("./mock-api");
    return mockFetch(method, path, body);
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  try {
    return await fetch(`${API_URL}${path}`, {
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let res = await send(method, path, body);

  // Access cookie may have just expired: refresh once and retry.
  if (res.status === 401 && !USE_MOCK_API && path !== "/api/auth/refresh") {
    const refreshed = await authClient.refreshSession();
    if (refreshed) res = await send(method, path, body);
  }

  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401) onUnauthorized?.();
    throw new ApiError(errorMessage(res.status, data), res.status, data);
  }
  return data as T;
}

function errorMessage(status: number, data: unknown): string {
  const fromBody =
    data && typeof data === "object"
      ? ((data as { message?: string; error?: string }).message ??
        (data as { error?: string }).error)
      : typeof data === "string" && data.length < 200 && !data.trimStart().startsWith("<")
        ? data
        : undefined;

  if (status === 401) return "Your session has expired. Please sign in again.";
  if (status === 404) return fromBody ?? "Not found.";
  if (status >= 500 && !fromBody) return "Something went wrong on our side. Please try again.";
  return fromBody ?? `Request failed (${status}).`;
}

const qs = (params: Record<string, string | undefined>) => {
  const search = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v) search.set(k, v);
  const s = search.toString();
  return s ? `?${s}` : "";
};

/** Saved recipes may come back as an array, {recipes}, {items} or a slot-keyed map. */
function normalizeSaved(data: unknown): SavedRecipe[] {
  if (Array.isArray(data)) return data as SavedRecipe[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    if (Array.isArray(obj.recipes)) return obj.recipes as SavedRecipe[];
    if (Array.isArray(obj.items)) return obj.items as SavedRecipe[];
    const map = (obj.saved ?? obj.recipes ?? obj) as Record<string, SavedRecipe | null>;
    return Object.entries(map)
      .filter(([, r]) => r && typeof r === "object" && "id" in r)
      .map(([slot, r]) => ({ ...(r as SavedRecipe), slot: (r as SavedRecipe).slot ?? slot }));
  }
  return [];
}

function normalizeList<T>(data: unknown, key: string): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object") {
    const obj = data as Record<string, unknown>;
    const list = obj[key] ?? obj.items ?? obj.data;
    if (Array.isArray(list)) return list as T[];
  }
  return [];
}

// ---------- Auth ----------
export const getMe = () => request<MeResponse>("GET", "/api/auth/me");

// ---------- Customer ----------
export const getProfile = () => request<ProfileResponse>("GET", "/api/customers/profile");
export const createProfile = (input: ProfileInput) =>
  request<ProfileResponse>("POST", "/api/customers/profile", input);
export const updateProfile = (input: Partial<ProfileInput>) =>
  request<ProfileResponse>("PATCH", "/api/customers/profile", input);

// ---------- Ingredients ----------
export const getIngredients = async (search?: string) =>
  normalizeList<Ingredient>(await request("GET", `/api/ingredients${qs({ search })}`), "ingredients");
export const getEssentials = async (search?: string) =>
  normalizeList<Essential>(
    await request("GET", `/api/ingredients/essentials${qs({ search })}`),
    "essentials",
  );

// ---------- Pantry ----------
export const getPantry = () => request<PantryResponse>("GET", "/api/pantry");
export const addIngredient = (ingredientId: string) =>
  request("POST", "/api/pantry/ingredients", { ingredient_id: ingredientId });
export const removeIngredient = (ingredientId: string) =>
  request("DELETE", `/api/pantry/ingredients/${encodeURIComponent(ingredientId)}`);
export const addEssential = (essentialId: string) =>
  request("POST", "/api/pantry/essentials", { essential_id: essentialId });
export const removeEssential = (essentialId: string) =>
  request("DELETE", `/api/pantry/essentials/${encodeURIComponent(essentialId)}`);

// ---------- Recipes ----------
export const generateRecipes = (filters: RecipeFilters) =>
  request<GenerateRecipesResponse>("POST", "/api/recipes/generate", filters);
export const changeRecipe = (req: ChangeRecipeRequest) =>
  request<ChangeRecipeResponse>("POST", "/api/recipes/change", req);
export const saveRecipe = (req: SaveRecipeRequest) =>
  request<SaveRecipeResponse>("POST", "/api/recipes/save", req);
export const getSavedRecipes = async () => normalizeSaved(await request("GET", "/api/recipes/saved"));
export const markRecipeHad = (recipeId: string) =>
  request<MarkHadResponse>("POST", `/api/recipes/${encodeURIComponent(recipeId)}/had`);

// ---------- Nutrition ----------
export const getTodayNutrition = () => request<TodayNutrition>("GET", "/api/nutrition/today");
export const getWeeklyNutrition = () => request<WeeklyNutrition>("GET", "/api/nutrition/week");
export const addOutsideFood = (req: OutsideFoodRequest) =>
  request<OutsideFoodResponse>("POST", "/api/nutrition/food", req);
