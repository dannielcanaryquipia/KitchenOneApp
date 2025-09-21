-- SQL script to populate pizza_topping_options table
-- This script will help you set up the correct toppings for each pizza product

-- First, let's see what pizza options we have
SELECT 
  po.id as pizza_option_id,
  po.size,
  po.price,
  p.name as product_name,
  p.description
FROM pizza_options po
JOIN products p ON po.product_id = p.id
WHERE p.category_id = (SELECT id FROM categories WHERE name = 'Pizza')
ORDER BY p.name, po.size;

-- Now let's see what toppings we have
SELECT id, name FROM toppings ORDER BY name;

-- Example: For "Pepperoni and Ham" pizza, we need to add these toppings:
-- Cheese, Pepperoni, Ham

-- Here's how to manually add toppings for specific pizza options
-- Replace the pizza_option_id with the actual ID from the first query above

-- For Pepperoni and Ham pizza (assuming pizza_option_id exists):
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pepperoni')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ham'));

-- For Kitchen One Special pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pepperoni')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ham')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Bacon Bits')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ground Pork')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Green Bell Pepper')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Red Bell Pepper')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Onion')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Mushroom')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pineapple'));

-- For All-meat pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pepperoni')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ham')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Bacon Bits')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ground Pork'));

-- For Hawaiian pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ham')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Ground Beef')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pineapple'));

-- For Aloha Chicken BBQ pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Chicken')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Onion')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pineapple'));

-- For Cheese pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese'));

-- For Vegetarian pizza:
-- INSERT INTO pizza_topping_options (pizza_option_id, topping_id) VALUES
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Cheese')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Tomato')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Green Bell Pepper')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Red Bell Pepper')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Onion')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Mushroom')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Black Olives')),
-- ('pizza_option_id_here', (SELECT id FROM toppings WHERE name = 'Pineapple'));

-- After running the INSERT statements, verify the data:
SELECT 
  pto.pizza_option_id,
  po.size,
  p.name as product_name,
  t.name as topping_name
FROM pizza_topping_options pto
JOIN pizza_options po ON pto.pizza_option_id = po.id
JOIN products p ON po.product_id = p.id
JOIN toppings t ON pto.topping_id = t.id
ORDER BY p.name, po.size, t.name; 