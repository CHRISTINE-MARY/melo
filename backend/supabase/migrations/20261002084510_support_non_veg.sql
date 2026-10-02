ALTER TABLE ingredients
ADD COLUMN food_type VARCHAR(20) NOT NULL DEFAULT 'vegetarian';

ALTER TABLE ingredients
ADD CONSTRAINT ingredients_food_type_check
CHECK (food_type IN ('vegetarian', 'non_vegetarian'));

