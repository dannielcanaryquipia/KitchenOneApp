-- =====================================================
-- KITCHEN ONE DATABASE SCHEMA - EXACT REPLICA
-- Complete SQL setup with RLS disabled
-- =====================================================

-- =====================================================
-- 1. ENUM DEFINITIONS
-- =====================================================

-- Order status enum
CREATE TYPE order_status AS ENUM (
  'Pending',
  'Preparing',
  'Ready for Pickup',
  'Out for Delivery',
  'Delivered',
  'Cancelled'
);

-- Payment status enum
CREATE TYPE payment_status AS ENUM (
  'Pending',
  'Verified',
  'Paid',
  'Failed',
  'Refunded'
);

-- Delivery status enum
CREATE TYPE delivery_status AS ENUM (
  'Assigned',
  'Picked Up',
  'In Transit',
  'Delivered',
  'Failed'
);

-- =====================================================
-- 2. CREATE TABLES (EXACT ORDER AS YOUR SCHEMA)
-- =====================================================

-- Addresses table
CREATE TABLE public.addresses (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  label text,
  full_address text NOT NULL,
  is_default boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT addresses_pkey PRIMARY KEY (id),
  CONSTRAINT addresses_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- Categories table
CREATE TABLE public.categories (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT categories_pkey PRIMARY KEY (id)
);

-- Crusts table
CREATE TABLE public.crusts (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT crusts_pkey PRIMARY KEY (id)
);

-- Delivery assignments table
CREATE TABLE public.delivery_assignments (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  rider_id uuid,
  assigned_at timestamp with time zone DEFAULT now(),
  picked_up_at timestamp with time zone,
  delivered_at timestamp with time zone,
  status delivery_status DEFAULT 'Assigned',
  notes text,
  CONSTRAINT delivery_assignments_pkey PRIMARY KEY (id),
  CONSTRAINT delivery_assignments_rider_id_fkey FOREIGN KEY (rider_id) REFERENCES public.riders(id),
  CONSTRAINT delivery_assignments_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id)
);

-- Inventory transactions table
CREATE TABLE public.inventory_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL,
  transaction_type text NOT NULL,
  quantity integer NOT NULL,
  reason text,
  performed_by uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT inventory_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT inventory_transactions_performed_by_fkey FOREIGN KEY (performed_by) REFERENCES auth.users(id),
  CONSTRAINT inventory_transactions_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id)
);

-- Notifications table
CREATE TABLE public.notifications (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL,
  is_read boolean DEFAULT false,
  related_order_id uuid,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT notifications_pkey PRIMARY KEY (id),
  CONSTRAINT notifications_related_order_id_fkey FOREIGN KEY (related_order_id) REFERENCES public.orders(id),
  CONSTRAINT notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- Order item toppings table
CREATE TABLE public.order_item_toppings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_item_id uuid NOT NULL,
  topping_id uuid NOT NULL,
  CONSTRAINT order_item_toppings_pkey PRIMARY KEY (id),
  CONSTRAINT order_item_toppings_order_item_id_fkey FOREIGN KEY (order_item_id) REFERENCES public.order_items(id),
  CONSTRAINT order_item_toppings_topping_id_fkey FOREIGN KEY (topping_id) REFERENCES public.toppings(id)
);

-- Order items table
CREATE TABLE public.order_items (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  product_id uuid NOT NULL,
  pizza_option_id uuid,
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price numeric NOT NULL CHECK (unit_price >= 0::numeric),
  customization_details jsonb,
  selected_size text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT order_items_pkey PRIMARY KEY (id),
  CONSTRAINT order_items_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id),
  CONSTRAINT order_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id)
);

-- Order notes table
CREATE TABLE public.order_notes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  note text NOT NULL,
  added_by uuid NOT NULL,
  note_type text DEFAULT 'general',
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT order_notes_pkey PRIMARY KEY (id),
  CONSTRAINT order_notes_added_by_fkey FOREIGN KEY (added_by) REFERENCES auth.users(id),
  CONSTRAINT order_notes_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id)
);

-- Order status history table
CREATE TABLE public.order_status_history (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  status text NOT NULL,
  changed_by uuid,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT order_status_history_pkey PRIMARY KEY (id),
  CONSTRAINT order_status_history_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id),
  CONSTRAINT order_status_history_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id)
);

-- Orders table
CREATE TABLE public.orders (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  delivery_address_id uuid NOT NULL,
  total_amount numeric NOT NULL,
  status order_status NOT NULL DEFAULT 'Pending',
  payment_method text,
  payment_status payment_status NOT NULL DEFAULT 'Pending',
  order_notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  proof_of_payment_url text,
  estimated_delivery_time timestamp with time zone,
  actual_delivery_time timestamp with time zone,
  customer_notes text,
  admin_notes text,
  CONSTRAINT orders_pkey PRIMARY KEY (id),
  CONSTRAINT orders_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id),
  CONSTRAINT orders_delivery_address_id_fkey FOREIGN KEY (delivery_address_id) REFERENCES public.addresses(id)
);

-- Payment transactions table
CREATE TABLE public.payment_transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  amount numeric NOT NULL,
  payment_method text NOT NULL,
  status payment_status DEFAULT 'Pending',
  transaction_reference text,
  proof_of_payment_url text,
  verified_by uuid,
  verified_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT payment_transactions_pkey PRIMARY KEY (id),
  CONSTRAINT payment_transactions_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id),
  CONSTRAINT payment_transactions_order_id_fkey FOREIGN KEY (order_id) REFERENCES public.orders(id)
);

-- Pizza options table
CREATE TABLE public.pizza_options (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  product_id uuid,
  size text NOT NULL,
  price numeric NOT NULL,
  crust_id uuid NOT NULL,
  CONSTRAINT pizza_options_pkey PRIMARY KEY (id),
  CONSTRAINT pizza_options_crust_id_fkey FOREIGN KEY (crust_id) REFERENCES public.crusts(id),
  CONSTRAINT pizza_options_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id)
);

-- Pizza topping options table
CREATE TABLE public.pizza_topping_options (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  pizza_option_id uuid,
  topping_id uuid,
  CONSTRAINT pizza_topping_options_pkey PRIMARY KEY (id),
  CONSTRAINT pizza_topping_options_topping_id_fkey FOREIGN KEY (topping_id) REFERENCES public.toppings(id)
);

-- Product stock table
CREATE TABLE public.product_stock (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL UNIQUE,
  quantity integer NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  last_updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT product_stock_pkey PRIMARY KEY (id),
  CONSTRAINT product_stock_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id)
);

-- Products table
CREATE TABLE public.products (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  description text,
  category_id uuid,
  base_price numeric NOT NULL CHECK (base_price >= 0::numeric),
  image_url text,
  gallery_image_urls text[],
  is_available boolean DEFAULT true,
  is_recommended boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  preparation_time_minutes integer DEFAULT 30,
  is_featured boolean DEFAULT false,
  allergens text[],
  nutritional_info jsonb,
  CONSTRAINT products_pkey PRIMARY KEY (id),
  CONSTRAINT products_category_id_fkey FOREIGN KEY (category_id) REFERENCES public.categories(id)
);

-- Profiles table
CREATE TABLE public.profiles (
  id uuid NOT NULL,
  username text NOT NULL UNIQUE,
  full_name text,
  phone_number text,
  role text NOT NULL DEFAULT 'customer',
  avatar_url text,
  created_at timestamp with time zone DEFAULT now(),
  email_verified boolean DEFAULT false,
  phone_verified boolean DEFAULT false,
  last_login timestamp with time zone,
  preferences jsonb,
  CONSTRAINT profiles_pkey PRIMARY KEY (id),
  CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id)
);

-- Riders table
CREATE TABLE public.riders (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  vehicle_number text,
  is_available boolean DEFAULT true,
  current_location jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT riders_pkey PRIMARY KEY (id),
  CONSTRAINT riders_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- Saved products table
CREATE TABLE public.saved_products (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  product_id uuid NOT NULL,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT saved_products_pkey PRIMARY KEY (id),
  CONSTRAINT saved_products_product_id_fkey FOREIGN KEY (product_id) REFERENCES public.products(id),
  CONSTRAINT saved_products_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- Toppings table
CREATE TABLE public.toppings (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL,
  CONSTRAINT toppings_pkey PRIMARY KEY (id)
);

-- User preferences table
CREATE TABLE public.user_preferences (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  preference_key text NOT NULL,
  preference_value jsonb,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT user_preferences_pkey PRIMARY KEY (id),
  CONSTRAINT user_preferences_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id)
);

-- =====================================================
-- 3. ADD MISSING FOREIGN KEY CONSTRAINTS
-- =====================================================

-- Add missing foreign key for pizza_topping_options
ALTER TABLE public.pizza_topping_options 
ADD CONSTRAINT pizza_topping_options_pizza_option_id_fkey 
FOREIGN KEY (pizza_option_id) REFERENCES public.pizza_options(id);

-- =====================================================
-- 4. INDEXES FOR PERFORMANCE
-- =====================================================

-- Core table indexes
CREATE INDEX idx_profiles_role ON public.profiles(role);
CREATE INDEX idx_products_category_id ON public.products(category_id);
CREATE INDEX idx_products_is_available ON public.products(is_available);
CREATE INDEX idx_products_is_recommended ON public.products(is_recommended);
CREATE INDEX idx_products_is_featured ON public.products(is_featured);
CREATE INDEX idx_product_stock_quantity ON public.product_stock(quantity);
CREATE INDEX idx_addresses_user_id ON public.addresses(user_id);
CREATE INDEX idx_addresses_is_default ON public.addresses(is_default);

-- Order related indexes
CREATE INDEX idx_orders_user_id ON public.orders(user_id);
CREATE INDEX idx_orders_status ON public.orders(status);
CREATE INDEX idx_orders_payment_status ON public.orders(payment_status);
CREATE INDEX idx_orders_created_at ON public.orders(created_at);
CREATE INDEX idx_order_items_order_id ON public.order_items(order_id);
CREATE INDEX idx_order_items_product_id ON public.order_items(product_id);

-- Pizza related indexes
CREATE INDEX idx_pizza_options_product_id ON public.pizza_options(product_id);
CREATE INDEX idx_pizza_options_crust_id ON public.pizza_options(crust_id);
CREATE INDEX idx_pizza_topping_options_pizza_option_id ON public.pizza_topping_options(pizza_option_id);
CREATE INDEX idx_pizza_topping_options_topping_id ON public.pizza_topping_options(topping_id);

-- Delivery related indexes
CREATE INDEX idx_riders_user_id ON public.riders(user_id);
CREATE INDEX idx_riders_is_available ON public.riders(is_available);
CREATE INDEX idx_delivery_assignments_order_id ON public.delivery_assignments(order_id);
CREATE INDEX idx_delivery_assignments_rider_id ON public.delivery_assignments(rider_id);
CREATE INDEX idx_delivery_assignments_status ON public.delivery_assignments(status);

-- Payment related indexes
CREATE INDEX idx_payment_transactions_order_id ON public.payment_transactions(order_id);
CREATE INDEX idx_payment_transactions_status ON public.payment_transactions(status);

-- Inventory related indexes
CREATE INDEX idx_inventory_transactions_product_id ON public.inventory_transactions(product_id);
CREATE INDEX idx_inventory_transactions_performed_by ON public.inventory_transactions(performed_by);

-- Notification related indexes
CREATE INDEX idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX idx_notifications_is_read ON public.notifications(is_read);
CREATE INDEX idx_notifications_related_order_id ON public.notifications(related_order_id);

-- Order notes indexes
CREATE INDEX idx_order_notes_order_id ON public.order_notes(order_id);
CREATE INDEX idx_order_notes_added_by ON public.order_notes(added_by);

-- Order status history indexes
CREATE INDEX idx_order_status_history_order_id ON public.order_status_history(order_id);
CREATE INDEX idx_order_status_history_changed_by ON public.order_status_history(changed_by);

-- Order item toppings indexes
CREATE INDEX idx_order_item_toppings_order_item_id ON public.order_item_toppings(order_item_id);
CREATE INDEX idx_order_item_toppings_topping_id ON public.order_item_toppings(topping_id);

-- Saved products indexes
CREATE INDEX idx_saved_products_user_id ON public.saved_products(user_id);
CREATE INDEX idx_saved_products_product_id ON public.saved_products(product_id);
CREATE INDEX idx_saved_products_created_at ON public.saved_products(created_at DESC);

-- User preferences indexes
CREATE INDEX idx_user_preferences_user_id ON public.user_preferences(user_id);
CREATE INDEX idx_user_preferences_preference_key ON public.user_preferences(preference_key);

-- =====================================================
-- 5. TRIGGERS AND FUNCTIONS
-- =====================================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at columns
CREATE TRIGGER update_products_updated_at 
  BEFORE UPDATE ON public.products 
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at 
  BEFORE UPDATE ON public.orders
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_riders_updated_at
  BEFORE UPDATE ON public.riders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_transactions_updated_at 
  BEFORE UPDATE ON public.payment_transactions 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_user_preferences_updated_at 
  BEFORE UPDATE ON public.user_preferences 
  FOR EACH ROW 
  EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 6. DISABLE ROW LEVEL SECURITY (RLS)
-- =====================================================

-- Disable RLS on all tables
ALTER TABLE public.addresses DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.crusts DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_assignments DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_item_toppings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_notes DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_transactions DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.pizza_options DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.pizza_topping_options DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_stock DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.riders DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_products DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.toppings DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences DISABLE ROW LEVEL SECURITY;

-- =====================================================
-- 7. TABLE COMMENTS
-- =====================================================

COMMENT ON TABLE public.addresses IS 'Customer delivery addresses';
COMMENT ON TABLE public.categories IS 'Product categories for menu organization';
COMMENT ON TABLE public.crusts IS 'Available pizza crust types';
COMMENT ON TABLE public.delivery_assignments IS 'Order delivery assignments to riders';
COMMENT ON TABLE public.inventory_transactions IS 'Inventory movement tracking';
COMMENT ON TABLE public.notifications IS 'User notification system';
COMMENT ON TABLE public.order_item_toppings IS 'Toppings selected for specific order items';
COMMENT ON TABLE public.order_items IS 'Individual items within orders';
COMMENT ON TABLE public.order_notes IS 'Order history and notes';
COMMENT ON TABLE public.order_status_history IS 'Order status change history';
COMMENT ON TABLE public.orders IS 'Customer orders with status tracking';
COMMENT ON TABLE public.payment_transactions IS 'Payment transaction records';
COMMENT ON TABLE public.pizza_options IS 'Size and crust options for pizzas';
COMMENT ON TABLE public.pizza_topping_options IS 'Topping availability per pizza option';
COMMENT ON TABLE public.product_stock IS 'Inventory management for products';
COMMENT ON TABLE public.products IS 'Menu items with pricing and availability';
COMMENT ON TABLE public.profiles IS 'User profiles with role-based access control';
COMMENT ON TABLE public.riders IS 'Delivery staff information';
COMMENT ON TABLE public.saved_products IS 'User saved/favorited products';
COMMENT ON TABLE public.toppings IS 'Available pizza toppings';
COMMENT ON TABLE public.user_preferences IS 'User preference settings';

-- =====================================================
-- 8. SAMPLE DATA (OPTIONAL)
-- =====================================================

-- Insert default categories
INSERT INTO public.categories (name) VALUES
('Pasta'),
('Pizza'),
('Sides');

-- Insert default crusts
INSERT INTO public.crusts (name) VALUES
('Super Thin'),
('Thin'),
('Regular'),
('Thick');

-- Insert sample toppings
INSERT INTO public.toppings (name) VALUES
('Cheese'),
('Pepperoni'),
('Ham'),
('Bacon Bits'),
('Ground Pork'),
('Ground Beef'),
('Chicken'),
('Tomato'),
('Green Bell Pepper'),
('Red Bell Pepper'),
('Onion'),
('Mushroom'),
('Black Olives'),
('Pineapple');

-- =====================================================
-- END OF SCHEMA
-- ===================================================== 