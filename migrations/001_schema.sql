CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  password_hash text NOT NULL,
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  role text NOT NULL CHECK (role IN ('farmer', 'seller', 'admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessions (
  id text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessions_user_id_idx ON sessions (user_id);
CREATE INDEX IF NOT EXISTS sessions_expires_at_idx ON sessions (expires_at);

CREATE TABLE IF NOT EXISTS app_secrets (
  name text PRIMARY KEY,
  value text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS loan_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_ngn integer NOT NULL CHECK (amount_ngn > 0),
  purpose text NOT NULL,
  farm_name text NOT NULL,
  farm_location text NOT NULL,
  farm_size_ha numeric(8, 2) NOT NULL CHECK (farm_size_ha > 0),
  primary_crop text NOT NULL,
  years_farming integer NOT NULL CHECK (years_farming >= 0),
  notes text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  review_note text NOT NULL DEFAULT '',
  reviewed_by uuid REFERENCES users(id),
  reviewed_at timestamptz,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS loan_applications_user_id_idx ON loan_applications (user_id);
CREATE INDEX IF NOT EXISTS loan_applications_status_idx ON loan_applications (status);

CREATE TABLE IF NOT EXISTS seed_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  crop text NOT NULL,
  variety text NOT NULL,
  description text NOT NULL,
  price_ngn integer NOT NULL CHECK (price_ngn > 0),
  unit text NOT NULL,
  stock integer NOT NULL CHECK (stock >= 0),
  accent text NOT NULL DEFAULT 'leaf',
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS seed_cart_items (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES seed_products(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (user_id, product_id)
);

CREATE TABLE IF NOT EXISTS seed_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'fulfilled', 'cancelled')),
  total_ngn integer NOT NULL CHECK (total_ngn >= 0),
  delivery_name text NOT NULL,
  delivery_phone text NOT NULL,
  delivery_address text NOT NULL,
  delivery_city text NOT NULL,
  delivery_state text NOT NULL,
  payment_status text NOT NULL DEFAULT 'placeholder',
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS seed_orders_user_id_idx ON seed_orders (user_id);

CREATE TABLE IF NOT EXISTS seed_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES seed_orders(id) ON DELETE CASCADE,
  product_id uuid REFERENCES seed_products(id),
  crop text NOT NULL,
  variety text NOT NULL,
  unit text NOT NULL,
  unit_price_ngn integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS seller_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  farm_name text NOT NULL,
  city text NOT NULL,
  state text NOT NULL,
  bio text NOT NULL DEFAULT '',
  is_sample boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS market_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  price_cents integer NOT NULL CHECK (price_cents > 0),
  unit text NOT NULL,
  stock integer NOT NULL CHECK (stock >= 0),
  active boolean NOT NULL DEFAULT true,
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS market_listings_seller_id_idx ON market_listings (seller_id);
CREATE INDEX IF NOT EXISTS market_listings_active_idx ON market_listings (active);

CREATE TABLE IF NOT EXISTS market_cart_items (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  listing_id uuid NOT NULL REFERENCES market_listings(id) ON DELETE CASCADE,
  quantity integer NOT NULL CHECK (quantity > 0),
  PRIMARY KEY (user_id, listing_id)
);

CREATE TABLE IF NOT EXISTS market_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'placed' CHECK (status IN ('placed', 'fulfilled', 'cancelled')),
  total_cents integer NOT NULL CHECK (total_cents >= 0),
  delivery_name text NOT NULL,
  delivery_phone text NOT NULL,
  delivery_address text NOT NULL,
  delivery_city text NOT NULL,
  delivery_region text NOT NULL,
  payment_status text NOT NULL DEFAULT 'placeholder',
  is_sample boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS market_orders_buyer_id_idx ON market_orders (buyer_id);

CREATE TABLE IF NOT EXISTS market_order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES market_orders(id) ON DELETE CASCADE,
  listing_id uuid REFERENCES market_listings(id),
  seller_id uuid NOT NULL REFERENCES users(id),
  name text NOT NULL,
  unit text NOT NULL,
  unit_price_cents integer NOT NULL,
  quantity integer NOT NULL CHECK (quantity > 0),
  farm_name text NOT NULL,
  farm_location text NOT NULL
);

CREATE INDEX IF NOT EXISTS market_order_items_seller_id_idx ON market_order_items (seller_id);
