ALTER TABLE seed_products ADD COLUMN IF NOT EXISTS price_cents integer;
ALTER TABLE loan_applications ADD COLUMN IF NOT EXISTS amount_cents integer;
ALTER TABLE seed_orders ADD COLUMN IF NOT EXISTS total_cents integer;
ALTER TABLE seed_order_items ADD COLUMN IF NOT EXISTS unit_price_cents integer;

ALTER TABLE seed_products ALTER COLUMN price_ngn SET DEFAULT 1;
ALTER TABLE loan_applications ALTER COLUMN amount_ngn SET DEFAULT 1;
ALTER TABLE seed_orders ALTER COLUMN total_ngn SET DEFAULT 0;
ALTER TABLE seed_order_items ALTER COLUMN unit_price_ngn SET DEFAULT 1;

UPDATE seed_products SET price_cents = CASE variety
  WHEN 'SAMMAZ 15' THEN 1800
  WHEN 'FARO 44' THEN 2200
  WHEN 'IT99K-573-1-1' THEN 1200
  WHEN 'Roma VF' THEN 800
  WHEN 'Nsukka Yellow' THEN 700
  WHEN 'TGX 1448-2E' THEN 1600
  WHEN 'SAMNUT 24' THEN 2000
  WHEN 'CSR-01' THEN 1400
  ELSE GREATEST(100, ROUND(price_ngn / 16.0 * 100)::integer)
END
WHERE price_cents IS NULL;

UPDATE loan_applications
SET amount_cents = CASE
  WHEN is_sample AND amount_ngn = 450000 THEN 120000
  WHEN is_sample AND amount_ngn = 200000 THEN 65000
  WHEN is_sample THEN 100000
  ELSE GREATEST(10000, ROUND(amount_ngn / 16.0 * 100)::integer)
END
WHERE amount_cents IS NULL;

UPDATE seed_order_items i
SET unit_price_cents = COALESCE(p.price_cents, GREATEST(100, ROUND(i.unit_price_ngn / 16.0 * 100)::integer))
FROM seed_products p
WHERE i.product_id = p.id AND i.unit_price_cents IS NULL;

UPDATE seed_order_items
SET unit_price_cents = GREATEST(100, ROUND(unit_price_ngn / 16.0 * 100)::integer)
WHERE unit_price_cents IS NULL;

UPDATE seed_orders o
SET total_cents = COALESCE((
  SELECT SUM(i.unit_price_cents * i.quantity)
  FROM seed_order_items i
  WHERE i.order_id = o.id
), 0)
WHERE o.total_cents IS NULL;

UPDATE seed_products SET price_cents = 100 WHERE price_cents IS NULL OR price_cents <= 0;
UPDATE loan_applications SET amount_cents = 10000 WHERE amount_cents IS NULL OR amount_cents <= 0;
UPDATE seed_orders SET total_cents = 0 WHERE total_cents IS NULL;
UPDATE seed_order_items SET unit_price_cents = 100 WHERE unit_price_cents IS NULL OR unit_price_cents <= 0;
