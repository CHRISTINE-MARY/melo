-- Allow customer_ingredients to reference either
-- a normal ingredient OR an essential.

ALTER TABLE customer_ingredients
  ALTER COLUMN ingredient_id DROP NOT NULL;

ALTER TABLE customer_ingredients
  ADD COLUMN essential_id UUID
    REFERENCES essentials(id)
    ON DELETE CASCADE;

-- Exactly one of ingredient_id / essential_id must be set.
ALTER TABLE customer_ingredients
  ADD CONSTRAINT customer_ingredients_one_item_check
  CHECK (
    (ingredient_id IS NOT NULL AND essential_id IS NULL)
    OR
    (ingredient_id IS NULL AND essential_id IS NOT NULL)
  );

-- Each customer can have an ingredient only once.
CREATE UNIQUE INDEX IF NOT EXISTS
  idx_customer_ingredients_unique
ON customer_ingredients(customer_id, ingredient_id);

-- Each customer can have an essential only once.
CREATE UNIQUE INDEX IF NOT EXISTS
  idx_customer_essentials_unique
ON customer_ingredients(customer_id, essential_id);


CREATE OR REPLACE FUNCTION add_basic_essentials_to_customer()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN

  INSERT INTO customer_ingredients (
    customer_id,
    essential_id,
    is_available,
    usage_count
  )
  SELECT
    NEW.id,
    e.id,
    true,
    0
  FROM essentials e
  WHERE e.tier = 'basic'
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;


CREATE OR REPLACE TRIGGER trigger_add_basic_essentials
AFTER INSERT ON customers
FOR EACH ROW
EXECUTE FUNCTION add_basic_essentials_to_customer();

