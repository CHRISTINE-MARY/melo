ALTER TABLE recipes
ADD COLUMN slot VARCHAR(30);

ALTER TABLE recipes
ADD CONSTRAINT recipes_slot_check
CHECK (
  slot IN (
    'breakfast_main',
    'breakfast_side1',
    'breakfast_side2',
    'lunch_main',
    'lunch_side1',
    'lunch_side2',
    'dinner_main',
    'dinner_side1',
    'dinner_side2',
    'snack',
    'dessert'
  )
);

ALTER TABLE recipes
ADD CONSTRAINT recipes_customer_slot_unique
UNIQUE(customer_id, slot);