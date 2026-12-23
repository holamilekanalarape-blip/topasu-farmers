ALTER TABLE loan_applications ADD COLUMN IF NOT EXISTS farm_size_acres numeric(8, 2);
ALTER TABLE seed_orders ADD COLUMN IF NOT EXISTS delivery_zip text NOT NULL DEFAULT '';
ALTER TABLE market_orders ADD COLUMN IF NOT EXISTS delivery_zip text NOT NULL DEFAULT '';

UPDATE loan_applications
SET farm_size_acres = ROUND(farm_size_ha * 2.47105, 2)
WHERE farm_size_acres IS NULL;

UPDATE loan_applications
SET farm_size_acres = 0.10
WHERE farm_size_acres IS NULL OR farm_size_acres <= 0;

ALTER TABLE loan_applications ALTER COLUMN farm_size_ha SET DEFAULT 0.10;

UPDATE seed_products SET
  crop = 'Corn',
  variety = 'Pioneer P1197',
  description = 'Full-season corn hybrid for grain. One 80,000-kernel bag plants about 2.5 acres. Sample catalogue item.',
  price_cents = 28900,
  unit = '80,000-kernel bag',
  accent = 'gold'
WHERE is_sample = true AND variety = 'SAMMAZ 15';

UPDATE seed_products SET
  crop = 'Soybean',
  variety = 'Asgrow AG26XF1',
  description = 'Group 2 soybean seed with strong emergence. One 140,000-seed bag plants about 1 acre. Sample catalogue item.',
  price_cents = 6800,
  unit = '140,000-seed bag',
  accent = 'leaf'
WHERE is_sample = true AND variety = 'FARO 44';

UPDATE seed_products SET
  crop = 'Wheat',
  variety = 'SY Monument',
  description = 'Hard red winter wheat for grain and forage. Sample catalogue item.',
  price_cents = 3200,
  unit = '50 lb bag',
  accent = 'gold'
WHERE is_sample = true AND variety = 'IT99K-573-1-1';

UPDATE seed_products SET
  crop = 'Tomato',
  variety = 'Celebrity',
  description = 'Determinate slicing tomato for gardens and market stands. Sample catalogue item.',
  price_cents = 550,
  unit = '1 oz packet',
  accent = 'clay'
WHERE is_sample = true AND variety = 'Roma VF';

UPDATE seed_products SET
  crop = 'Sweet corn',
  variety = 'Bodacious',
  description = 'Yellow sweet corn seed for fresh-market plantings. Sample catalogue item.',
  price_cents = 900,
  unit = '1 lb bag',
  accent = 'gold'
WHERE is_sample = true AND variety = 'Nsukka Yellow';

UPDATE seed_products SET
  crop = 'Cotton',
  variety = 'Deltapine DP 1646 B2XF',
  description = 'Upland cotton seed for irrigated and dryland fields. One bag plants about 2.2 acres. Sample catalogue item.',
  price_cents = 34500,
  unit = 'bag',
  accent = 'leaf'
WHERE is_sample = true AND variety = 'TGX 1448-2E';

UPDATE seed_products SET
  crop = 'Peanut',
  variety = 'Georgia-06G',
  description = 'Runner peanut seed used across the Southeast. Sample catalogue item.',
  price_cents = 4800,
  unit = '50 lb bag',
  accent = 'gold'
WHERE is_sample = true AND variety = 'SAMNUT 24';

UPDATE seed_products SET
  crop = 'Alfalfa',
  variety = 'WL 354HQ',
  description = 'High-quality alfalfa seed for hay and haylage. One bag covers about 2 acres. Sample catalogue item.',
  price_cents = 11200,
  unit = '50 lb bag',
  accent = 'leaf'
WHERE is_sample = true AND variety = 'CSR-01';

UPDATE loan_applications
SET farm_name = 'Bello Family Farm',
    farm_location = 'Ames, Iowa',
    farm_size_acres = 9.00,
    primary_crop = CASE
      WHEN purpose LIKE 'Repair irrigation%' THEN 'Soybean'
      WHEN primary_crop IN ('Maize', 'Rice') THEN 'Corn'
      ELSE primary_crop
    END,
    purpose = CASE
      WHEN purpose LIKE 'Buy certified maize%' THEN 'Buy corn seed and fertilizer for the coming season'
      WHEN purpose LIKE 'Repair irrigation%' THEN 'Repair an irrigation pump and buy soybean seed'
      ELSE purpose
    END
WHERE is_sample = true;

UPDATE seed_orders
SET delivery_address = '1840 Farm Road',
    delivery_city = 'Ames',
    delivery_state = 'Iowa',
    delivery_zip = '50010',
    delivery_phone = '+12025550104',
    total_cents = 57800
WHERE is_sample = true;

UPDATE seed_order_items i
SET crop = p.crop,
    variety = p.variety,
    unit = p.unit,
    unit_price_cents = p.price_cents
FROM seed_products p, seed_orders o
WHERE i.product_id = p.id AND i.order_id = o.id AND o.is_sample = true;

UPDATE users SET phone = '+12025550104', whatsapp = '+12025550104' WHERE email = 'amina@topasu.demo';
UPDATE users SET phone = '+12025550101', whatsapp = '+12025550101' WHERE email = 'james@topasu.demo';
UPDATE users SET phone = '+12025550102', whatsapp = '+12025550102' WHERE email = 'elena@topasu.demo';
UPDATE users SET phone = '+12025550103', whatsapp = '+12025550103' WHERE email = 'marcus@topasu.demo';
UPDATE users SET phone = '+12025550100' WHERE email = 'admin@topasu.demo';
