CREATE INDEX IF NOT EXISTS seed_orders_pending_user_idx
  ON seed_orders (user_id, created_at)
  WHERE payment_status = 'pending';

CREATE INDEX IF NOT EXISTS market_orders_pending_buyer_idx
  ON market_orders (buyer_id, created_at)
  WHERE payment_status = 'pending';
