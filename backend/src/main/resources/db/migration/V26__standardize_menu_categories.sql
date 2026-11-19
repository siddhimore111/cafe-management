-- V26: Standardize menu categories and ensure branch_id is set
UPDATE cafe_menu_items SET branch_id = 1 WHERE branch_id IS NULL;
UPDATE cafe_menu_items SET category_name = 'Coffee' WHERE category_name IN ('Hot Coffee', 'Cold Coffee', 'hot coffee', 'cold coffee', 'coffee', 'Coffee');
UPDATE cafe_menu_items SET category_name = 'Tea & Beverages' WHERE category_name IN ('Tea', 'tea', 'Beverages', 'beverages');
UPDATE cafe_menu_items SET category_name = 'Sandwiches & Burgers' WHERE category_name IN ('Sandwich', 'sandwich', 'Burger', 'Burgers');
UPDATE cafe_menu_items SET category_name = 'Sides & Snacks' WHERE category_name IN ('Sides', 'sides', 'Snacks', 'snacks');
UPDATE cafe_menu_items SET category_name = 'Pizzas & Pastas' WHERE category_name IN ('Pizza', 'pizza', 'Main Course', 'main course', 'Pasta', 'Pastas');
UPDATE cafe_menu_items SET category_name = 'Bakery & Pastries' WHERE category_name IN ('Bakery', 'bakery', 'Pastries');
UPDATE cafe_menu_items SET category_name = 'Desserts' WHERE category_name IN ('Dessert', 'dessert');
