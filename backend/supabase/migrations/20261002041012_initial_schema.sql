-- =========================================================
-- CUSTOMERS
-- =========================================================

CREATE TABLE customers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,

  age INT,
  weight_kg DECIMAL(5,2),

  allergens JSONB NOT NULL DEFAULT '[]'::jsonb,
  health_issues JSONB NOT NULL DEFAULT '[]'::jsonb,

  diet_preference VARCHAR(30) NOT NULL,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- =========================================================
-- INGREDIENTS
-- =========================================================

CREATE TABLE ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL,

  breakfast_score DECIMAL(3,1) NOT NULL
    CHECK (breakfast_score BETWEEN 0 AND 10),

  lunch_score DECIMAL(3,1) NOT NULL
    CHECK (lunch_score BETWEEN 0 AND 10),

  dinner_score DECIMAL(3,1) NOT NULL
    CHECK (dinner_score BETWEEN 0 AND 10),

  dessert_score DECIMAL(3,1) NOT NULL
    CHECK (dessert_score BETWEEN 0 AND 10),

  snack_score DECIMAL(3,1) NOT NULL
    CHECK (snack_score BETWEEN 0 AND 10),

  calories DECIMAL(7,1) NOT NULL,
  protein_g DECIMAL(6,1) NOT NULL,
  carbs_g DECIMAL(6,1) NOT NULL,
  fat_g DECIMAL(6,1) NOT NULL,
  fiber_g DECIMAL(6,1) NOT NULL,
  added_sugar_g DECIMAL(6,1) NOT NULL,
  sodium_mg DECIMAL(8,1) NOT NULL,

  nutrition_source TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- =========================================================
-- ESSENTIALS
-- =========================================================

CREATE TABLE essentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  name VARCHAR(120) NOT NULL UNIQUE,
  category VARCHAR(60) NOT NULL,

  tier VARCHAR(10) NOT NULL
    CHECK (tier IN ('basic', 'extended')),

  calories DECIMAL(7,1) NOT NULL,
  protein_g DECIMAL(6,1) NOT NULL,
  carbs_g DECIMAL(6,1) NOT NULL,
  fat_g DECIMAL(6,1) NOT NULL,
  fiber_g DECIMAL(6,1) NOT NULL,
  added_sugar_g DECIMAL(6,1) NOT NULL,
  sodium_mg DECIMAL(8,1) NOT NULL,

  nutrition_source TEXT,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- =========================================================
-- CUSTOMER INGREDIENTS
-- =========================================================

CREATE TABLE customer_ingredients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL
    REFERENCES customers(id) ON DELETE CASCADE,

  ingredient_id UUID NOT NULL
    REFERENCES ingredients(id) ON DELETE CASCADE,

  is_available BOOLEAN NOT NULL DEFAULT true,

  usage_count INT NOT NULL DEFAULT 0
    CHECK (usage_count >= 0),

  last_used_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(customer_id, ingredient_id)
);


-- =========================================================
-- RECIPES
-- =========================================================

CREATE TABLE recipes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL
    REFERENCES customers(id) ON DELETE CASCADE,

  name VARCHAR(200) NOT NULL,

  meal_type VARCHAR(30) NOT NULL,
  cuisine VARCHAR(60),

  low_effort BOOLEAN NOT NULL DEFAULT false,

  instructions TEXT NOT NULL,

  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,

  calories DECIMAL(7,1) NOT NULL,
  protein_g DECIMAL(6,1) NOT NULL,
  carbs_g DECIMAL(6,1) NOT NULL,
  fat_g DECIMAL(6,1) NOT NULL,
  fiber_g DECIMAL(6,1) NOT NULL,
  added_sugar_g DECIMAL(6,1) NOT NULL,
  sodium_mg DECIMAL(8,1) NOT NULL,

  is_saved BOOLEAN NOT NULL DEFAULT false,
  is_current BOOLEAN NOT NULL DEFAULT true,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);




-- =========================================================
-- OUTSIDE / MANUAL FOOD ENTRIES
-- =========================================================

CREATE TABLE food_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL
    REFERENCES customers(id) ON DELETE CASCADE,

  food_name VARCHAR(200) NOT NULL,
  meal_type VARCHAR(30) NOT NULL,

  quantity_description VARCHAR(120),

  calories DECIMAL(7,1) NOT NULL,
  protein_g DECIMAL(6,1) NOT NULL,
  carbs_g DECIMAL(6,1) NOT NULL,
  fat_g DECIMAL(6,1) NOT NULL,
  fiber_g DECIMAL(6,1) NOT NULL,
  added_sugar_g DECIMAL(6,1) NOT NULL,
  sodium_mg DECIMAL(8,1) NOT NULL,

  source VARCHAR(30) NOT NULL
    CHECK (source IN ('llm_estimate', 'manual')),

  eaten_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);


-- =========================================================
-- DAILY NUTRITION
-- =========================================================

CREATE TABLE customer_nutrition_daily (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  customer_id UUID NOT NULL
    REFERENCES customers(id) ON DELETE CASCADE,

  date DATE NOT NULL,

  calories DECIMAL(8,1) NOT NULL DEFAULT 0,
  protein_g DECIMAL(7,1) NOT NULL DEFAULT 0,
  carbs_g DECIMAL(7,1) NOT NULL DEFAULT 0,
  fat_g DECIMAL(7,1) NOT NULL DEFAULT 0,
  fiber_g DECIMAL(7,1) NOT NULL DEFAULT 0,
  added_sugar_g DECIMAL(7,1) NOT NULL DEFAULT 0,
  sodium_mg DECIMAL(9,1) NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  UNIQUE(customer_id, date)
);


-- =========================================================
-- INDEXES
-- =========================================================

CREATE INDEX idx_customer_ingredients_customer
  ON customer_ingredients(customer_id);

CREATE INDEX idx_customer_ingredients_available
  ON customer_ingredients(customer_id, is_available);

CREATE INDEX idx_recipes_customer
  ON recipes(customer_id);

CREATE INDEX idx_recipes_customer_current
  ON recipes(customer_id, is_current);

CREATE INDEX idx_recipes_customer_saved
  ON recipes(customer_id, is_saved);

CREATE INDEX idx_food_entries_customer_date
  ON food_entries(customer_id, eaten_at);

CREATE INDEX idx_daily_nutrition_customer_date
  ON customer_nutrition_daily(customer_id, date);

CREATE INDEX idx_ingredients_category
  ON ingredients(category);

CREATE INDEX idx_essentials_category
  ON essentials(category);