-- =====================================================
-- SAMPLE DATA POPULATION SCRIPT
-- Run this in your Supabase SQL Editor to populate sample data
-- =====================================================

-- Clear existing data (optional - uncomment if you want to start fresh)
-- DELETE FROM public.products;
-- DELETE FROM public.categories;

-- Insert sample categories
INSERT INTO public.categories (name) VALUES
('Pasta'),
('Pizza'),
('Sides')
ON CONFLICT (name) DO NOTHING;

-- Insert sample products
INSERT INTO public.products (name, description, category_id, base_price, image_url, is_available, is_recommended) VALUES
-- Pasta Products
('Spaghetti Carbonara', 'Classic Italian pasta with eggs, cheese, and pancetta', 
 (SELECT id FROM public.categories WHERE name = 'Pasta'), 250.00, 
 'https://images.unsplash.com/photo-1621996346565-e3dbc353d2e5?w=400', true, true),

('Fettuccine Alfredo', 'Creamy pasta with parmesan cheese and butter', 
 (SELECT id FROM public.categories WHERE name = 'Pasta'), 280.00, 
 'https://images.unsplash.com/photo-1551183053-bf91a1d81141?w=400', true, true),

('Penne Arrabbiata', 'Spicy tomato sauce with garlic and chili peppers', 
 (SELECT id FROM public.categories WHERE name = 'Pasta'), 220.00, 
 'https://images.unsplash.com/photo-1556761223-4c4282c73f77?w=400', true, false),

-- Pizza Products
('Margherita Pizza', 'Classic pizza with tomato sauce, mozzarella, and basil', 
 (SELECT id FROM public.categories WHERE name = 'Pizza'), 350.00, 
 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=400', true, true),

('Pepperoni Pizza', 'Spicy pepperoni with melted cheese', 
 (SELECT id FROM public.categories WHERE name = 'Pizza'), 380.00, 
 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400', true, true),

('Hawaiian Pizza', 'Ham and pineapple with cheese', 
 (SELECT id FROM public.categories WHERE name = 'Pizza'), 400.00, 
 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400', true, false),

('Supreme Pizza', 'Loaded with pepperoni, sausage, mushrooms, and vegetables', 
 (SELECT id FROM public.categories WHERE name = 'Pizza'), 450.00, 
 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', true, true),

-- Sides Products
('Garlic Bread', 'Toasted bread with garlic butter and herbs', 
 (SELECT id FROM public.categories WHERE name = 'Sides'), 120.00, 
 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400', true, true),

('Caesar Salad', 'Fresh romaine lettuce with caesar dressing and croutons', 
 (SELECT id FROM public.categories WHERE name = 'Sides'), 180.00, 
 'https://images.unsplash.com/photo-1546793665-c74683f339c1?w=400', true, false),

('Mozzarella Sticks', 'Breaded mozzarella cheese sticks with marinara sauce', 
 (SELECT id FROM public.categories WHERE name = 'Sides'), 150.00, 
 'https://images.unsplash.com/photo-1565299624946-b28f40a0ca4b?w=400', true, true),

('Chicken Wings', 'Crispy wings with your choice of sauce', 
 (SELECT id FROM public.categories WHERE name = 'Sides'), 200.00, 
 'https://images.unsplash.com/photo-1567620832904-9bb5374c2ad0?w=400', true, false)
ON CONFLICT (name) DO NOTHING;

-- Insert sample product stock
INSERT INTO public.product_stock (product_id, quantity) VALUES
((SELECT id FROM public.products WHERE name = 'Spaghetti Carbonara'), 50),
((SELECT id FROM public.products WHERE name = 'Fettuccine Alfredo'), 45),
((SELECT id FROM public.products WHERE name = 'Penne Arrabbiata'), 40),
((SELECT id FROM public.products WHERE name = 'Margherita Pizza'), 30),
((SELECT id FROM public.products WHERE name = 'Pepperoni Pizza'), 35),
((SELECT id FROM public.products WHERE name = 'Hawaiian Pizza'), 25),
((SELECT id FROM public.products WHERE name = 'Supreme Pizza'), 20),
((SELECT id FROM public.products WHERE name = 'Garlic Bread'), 60),
((SELECT id FROM public.products WHERE name = 'Caesar Salad'), 40),
((SELECT id FROM public.products WHERE name = 'Mozzarella Sticks'), 35),
((SELECT id FROM public.products WHERE name = 'Chicken Wings'), 30)
ON CONFLICT (product_id) DO UPDATE SET quantity = EXCLUDED.quantity;

-- Verify the data
SELECT 'Categories' as table_name, COUNT(*) as count FROM public.categories
UNION ALL
SELECT 'Products' as table_name, COUNT(*) as count FROM public.products
UNION ALL
SELECT 'Product Stock' as table_name, COUNT(*) as count FROM public.product_stock;

-- Show recommended products
SELECT name, base_price, is_recommended FROM public.products WHERE is_recommended = true ORDER BY name; 