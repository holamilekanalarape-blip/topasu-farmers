CREATE TABLE IF NOT EXISTS platform_settings (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO platform_settings (key, value)
VALUES ('platform_fee_percent', '10')
ON CONFLICT (key) DO NOTHING;

ALTER TABLE seller_profiles
  ADD COLUMN IF NOT EXISTS stripe_account_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS charges_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS payouts_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS details_submitted boolean NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS seller_profiles_stripe_account_id_uidx
  ON seller_profiles (stripe_account_id)
  WHERE stripe_account_id <> '';

ALTER TABLE seed_orders
  ADD COLUMN IF NOT EXISTS stripe_session_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text NOT NULL DEFAULT '';

ALTER TABLE market_orders
  ADD COLUMN IF NOT EXISTS stripe_session_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS stripe_payment_intent_id text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS platform_fee_percent integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS platform_fee_cents integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS seller_id uuid REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS payout_status text NOT NULL DEFAULT 'pending';

CREATE UNIQUE INDEX IF NOT EXISTS seed_orders_stripe_session_id_uidx
  ON seed_orders (stripe_session_id)
  WHERE stripe_session_id <> '';

CREATE UNIQUE INDEX IF NOT EXISTS market_orders_stripe_session_id_uidx
  ON market_orders (stripe_session_id)
  WHERE stripe_session_id <> '';

CREATE TABLE IF NOT EXISTS stripe_events (
  id text PRIMARY KEY,
  type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);
