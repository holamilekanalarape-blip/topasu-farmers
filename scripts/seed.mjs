import { randomBytes, scrypt as scryptCb } from "node:crypto";
import { promisify } from "node:util";
import pg from "pg";
import { pgClientConfig } from "./pg-config.mjs";

const scrypt = promisify(scryptCb);
const url = process.env.DATABASE_URL?.trim() ?? "";

if (url === "") {
  console.log("seed: nothing to do");
  process.exit(0);
}

async function hashPassword(password) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$16384$8$1$${salt.toString("base64")}$${Buffer.from(hash).toString("base64")}`;
}

function randomPassword() {
  return randomBytes(18).toString("base64url");
}

const SAMPLE_EMAILS = [
  "amina@topasu.demo",
  "james@topasu.demo",
  "elena@topasu.demo",
  "marcus@topasu.demo",
];
const ADMIN_EMAIL = "admin@topasu.demo";

const client = new pg.Client(pgClientConfig(process.env.DATABASE_URL_UNPOOLED?.trim() || url));
await client.connect();

async function rotateSamplePasswords() {
  for (const email of SAMPLE_EMAILS) {
    const hash = await hashPassword(randomPassword());
    const updated = await client.query(
      "update users set password_hash = $1 where email = $2 returning id",
      [hash, email],
    );
    if (updated.rowCount) {
      await client.query("delete from sessions where user_id = $1", [updated.rows[0].id]);
    }
  }
}

async function syncSampleContacts() {
  const samples = [
    ["amina@topasu.demo", "+12025550104", "+12025550104", "https://www.facebook.com/example.aminafarm", "https://www.instagram.com/example.aminafarm", "https://x.com/exampleamina", "https://www.tiktok.com/@example.aminafarm"],
    ["james@topasu.demo", "+12025550101", "+12025550101", "https://www.facebook.com/example.whitakerfarm", "https://www.instagram.com/example.whitakerfarm", "https://x.com/examplewhitaker", "https://www.tiktok.com/@example.whitakerfarm"],
    ["elena@topasu.demo", "+12025550102", "+12025550102", "https://www.facebook.com/example.ruizorchards", "https://www.instagram.com/example.ruizorchards", "https://x.com/exampleruiz", "https://www.tiktok.com/@example.ruizorchards"],
    ["marcus@topasu.demo", "+12025550103", "+12025550103", "https://www.facebook.com/example.halepotato", "https://www.instagram.com/example.halepotato", "https://x.com/examplehale", "https://www.tiktok.com/@example.halepotato"],
  ];
  for (const [email, phone, whatsapp, facebook, instagram, x, tiktok] of samples) {
    await client.query(
      `update users
       set phone = $2, whatsapp = $3, facebook_url = $4, instagram_url = $5, x_url = $6, tiktok_url = $7
       where email = $1`,
      [email, phone, whatsapp, facebook, instagram, x, tiktok],
    );
  }
  console.log("seed: sample contacts updated");
}

async function syncSampleUsdPrices() {
  const catalogue = [
    ["SAMMAZ 15", "Corn", "Pioneer P1197", "Full-season corn hybrid for grain. One 80,000-kernel bag plants about 2.5 acres. Sample catalogue item.", 28900, "80,000-kernel bag", "gold"],
    ["Pioneer P1197", "Corn", "Pioneer P1197", "Full-season corn hybrid for grain. One 80,000-kernel bag plants about 2.5 acres. Sample catalogue item.", 28900, "80,000-kernel bag", "gold"],
    ["FARO 44", "Soybean", "Asgrow AG26XF1", "Group 2 soybean seed with strong emergence. One 140,000-seed bag plants about 1 acre. Sample catalogue item.", 6800, "140,000-seed bag", "leaf"],
    ["Asgrow AG26XF1", "Soybean", "Asgrow AG26XF1", "Group 2 soybean seed with strong emergence. One 140,000-seed bag plants about 1 acre. Sample catalogue item.", 6800, "140,000-seed bag", "leaf"],
    ["IT99K-573-1-1", "Wheat", "SY Monument", "Hard red winter wheat for grain and forage. Sample catalogue item.", 3200, "50 lb bag", "gold"],
    ["SY Monument", "Wheat", "SY Monument", "Hard red winter wheat for grain and forage. Sample catalogue item.", 3200, "50 lb bag", "gold"],
    ["Roma VF", "Tomato", "Celebrity", "Determinate slicing tomato for gardens and market stands. Sample catalogue item.", 550, "1 oz packet", "clay"],
    ["Celebrity", "Tomato", "Celebrity", "Determinate slicing tomato for gardens and market stands. Sample catalogue item.", 550, "1 oz packet", "clay"],
    ["Nsukka Yellow", "Sweet corn", "Bodacious", "Yellow sweet corn seed for fresh-market plantings. Sample catalogue item.", 900, "1 lb bag", "gold"],
    ["Bodacious", "Sweet corn", "Bodacious", "Yellow sweet corn seed for fresh-market plantings. Sample catalogue item.", 900, "1 lb bag", "gold"],
    ["TGX 1448-2E", "Cotton", "Deltapine DP 1646 B2XF", "Upland cotton seed for irrigated and dryland fields. One bag plants about 2.2 acres. Sample catalogue item.", 34500, "bag", "leaf"],
    ["Deltapine DP 1646 B2XF", "Cotton", "Deltapine DP 1646 B2XF", "Upland cotton seed for irrigated and dryland fields. One bag plants about 2.2 acres. Sample catalogue item.", 34500, "bag", "leaf"],
    ["SAMNUT 24", "Peanut", "Georgia-06G", "Runner peanut seed used across the Southeast. Sample catalogue item.", 4800, "50 lb bag", "gold"],
    ["Georgia-06G", "Peanut", "Georgia-06G", "Runner peanut seed used across the Southeast. Sample catalogue item.", 4800, "50 lb bag", "gold"],
    ["CSR-01", "Alfalfa", "WL 354HQ", "High-quality alfalfa seed for hay and haylage. One bag covers about 2 acres. Sample catalogue item.", 11200, "50 lb bag", "leaf"],
    ["WL 354HQ", "Alfalfa", "WL 354HQ", "High-quality alfalfa seed for hay and haylage. One bag covers about 2 acres. Sample catalogue item.", 11200, "50 lb bag", "leaf"],
  ];
  for (const [match, crop, variety, description, cents, unit, accent] of catalogue) {
    await client.query(
      `update seed_products
       set crop = $2, variety = $3, description = $4, price_cents = $5, unit = $6, accent = $7
       where variety = $1 and is_sample = true`,
      [match, crop, variety, description, cents, unit, accent],
    );
  }
  await client.query(
    `update loan_applications
     set amount_cents = case
       when purpose like 'Buy corn seed%' or purpose like 'Buy certified maize%' then 120000
       when purpose like 'Repair%' then 65000
       else amount_cents
     end,
     farm_name = 'Bello Family Farm',
     farm_location = 'Ames, Iowa',
     farm_size_acres = 9,
     primary_crop = case
       when purpose like 'Repair%' then 'Soybean'
       when primary_crop in ('Maize', 'Rice', 'Corn') then 'Corn'
       else primary_crop
     end,
     purpose = case
       when purpose like 'Buy certified maize%' then 'Buy corn seed and fertilizer for the coming season'
       when purpose like 'Repair irrigation%' then 'Repair an irrigation pump and buy soybean seed'
       else purpose
     end
     where is_sample = true`,
  );
  await client.query(
    `update seed_orders
     set delivery_address = '1840 Farm Road', delivery_city = 'Ames', delivery_state = 'Iowa',
         delivery_zip = '50010', delivery_phone = '+12025550104'
     where is_sample = true`,
  );
  await client.query(
    `update seed_order_items i
     set unit_price_cents = p.price_cents
     from seed_products p, seed_orders o
     where i.product_id = p.id and i.order_id = o.id and o.is_sample = true`,
  );
  await client.query(
    `update seed_orders o
     set total_cents = coalesce((
       select sum(i.unit_price_cents * i.quantity) from seed_order_items i where i.order_id = o.id
     ), 0)
     where o.is_sample = true`,
  );
  console.log("seed: sample USD prices updated");
}

async function syncAdminAccount() {
  const configured = process.env.TOPASU_ADMIN_PASSWORD?.trim() ?? "";
  const existing = await client.query("select id from users where email = $1", [ADMIN_EMAIL]);
  if (configured) {
    const hash = await hashPassword(configured);
    if (existing.rowCount) {
      await client.query("update users set password_hash = $1, role = 'admin' where id = $2", [
        hash,
        existing.rows[0].id,
      ]);
      await client.query("delete from sessions where user_id = $1", [existing.rows[0].id]);
    } else {
      await client.query(
        `insert into users (email, password_hash, name, phone, role)
         values ($1, $2, 'Topasu Staff', '08030000000', 'admin')`,
        [ADMIN_EMAIL, hash],
      );
    }
    console.log("seed: admin account synced from TOPASU_ADMIN_PASSWORD");
    return;
  }

  if (existing.rowCount) {
    const hash = await hashPassword(randomPassword());
    await client.query("update users set password_hash = $1 where id = $2", [hash, existing.rows[0].id]);
    await client.query("delete from sessions where user_id = $1", [existing.rows[0].id]);
    console.log("seed: admin password rotated because TOPASU_ADMIN_PASSWORD is unset");
    return;
  }

  console.log("seed: admin account skipped because TOPASU_ADMIN_PASSWORD is unset");
}

try {
  const existing = await client.query("select count(*)::int as count from users");
  if (existing.rows[0].count === 0) {
    await client.query("begin");

    const farmerHash = await hashPassword(randomPassword());
    const sellerHash = await hashPassword(randomPassword());
    const sampleHash = await hashPassword(randomPassword());
    const adminHash = await hashPassword(randomPassword());

    const users = await client.query(
      `insert into users (email, password_hash, name, phone, role) values
        ('amina@topasu.demo', $1, 'Amina Bello', '+12025550104', 'farmer'),
        ('james@topasu.demo', $2, 'James Whitaker', '+12025550101', 'seller'),
        ('admin@topasu.demo', $3, 'Topasu Staff', '+12025550100', 'admin'),
        ('elena@topasu.demo', $4, 'Elena Ruiz', '+12025550102', 'seller'),
        ('marcus@topasu.demo', $4, 'Marcus Hale', '+12025550103', 'seller')
       returning id, email`,
      [farmerHash, sellerHash, adminHash, sampleHash],
    );
    const byEmail = Object.fromEntries(users.rows.map((row) => [row.email, row.id]));

    await client.query(
      `insert into seller_profiles (user_id, farm_name, city, state, bio, is_sample) values
        ($1, 'Whitaker Family Farm', 'Ames', 'Iowa', 'Third-generation grain and sweet corn farm outside Ames. We pack orders within two days of harvest.', true),
        ($2, 'Ruiz Orchards', 'Fresno', 'California', 'Family orchard growing Hass avocados and stone fruit in the San Joaquin Valley.', true),
        ($3, 'Hale Potato Co.', 'Idaho Falls', 'Idaho', 'Russet and yellow potatoes grown on irrigated fields along the Snake River.', true)`,
      [byEmail["james@topasu.demo"], byEmail["elena@topasu.demo"], byEmail["marcus@topasu.demo"]],
    );

    await client.query(
      `insert into seed_products (crop, variety, description, price_cents, unit, stock, accent, is_sample) values
        ('Corn', 'Pioneer P1197', 'Full-season corn hybrid for grain. One 80,000-kernel bag plants about 2.5 acres. Sample catalogue item.', 28900, '80,000-kernel bag', 120, 'gold', true),
        ('Soybean', 'Asgrow AG26XF1', 'Group 2 soybean seed with strong emergence. One 140,000-seed bag plants about 1 acre. Sample catalogue item.', 6800, '140,000-seed bag', 80, 'leaf', true),
        ('Wheat', 'SY Monument', 'Hard red winter wheat for grain and forage. Sample catalogue item.', 3200, '50 lb bag', 95, 'gold', true),
        ('Tomato', 'Celebrity', 'Determinate slicing tomato for gardens and market stands. Sample catalogue item.', 550, '1 oz packet', 60, 'clay', true),
        ('Sweet corn', 'Bodacious', 'Yellow sweet corn seed for fresh-market plantings. Sample catalogue item.', 900, '1 lb bag', 40, 'gold', true),
        ('Cotton', 'Deltapine DP 1646 B2XF', 'Upland cotton seed for irrigated and dryland fields. One bag plants about 2.2 acres. Sample catalogue item.', 34500, 'bag', 70, 'leaf', true),
        ('Peanut', 'Georgia-06G', 'Runner peanut seed used across the Southeast. Sample catalogue item.', 4800, '50 lb bag', 55, 'gold', true),
        ('Alfalfa', 'WL 354HQ', 'High-quality alfalfa seed for hay and haylage. One bag covers about 2 acres. Sample catalogue item.', 11200, '50 lb bag', 48, 'leaf', true)`,
    );

    await client.query(
      `insert into market_listings (seller_id, name, category, description, price_cents, unit, stock, is_sample) values
        ($1, 'Sweet corn', 'Vegetables', 'Fresh bicolor sweet corn, picked this week. Sample listing from a US farm.', 450, 'dozen ears', 80, true),
        ($1, 'Yellow dent corn', 'Grains', 'Cleaned yellow dent corn for feed or milling. Sample listing from a US farm.', 1800, '50 lb bag', 40, true),
        ($2, 'Hass avocados', 'Fruit', 'Ripe Hass avocados packed in 10 lb cartons. Sample listing from a US farm.', 2800, '10 lb carton', 35, true),
        ($2, 'Valencia oranges', 'Fruit', 'Juicing oranges from the Central Valley. Sample listing from a US farm.', 2200, '20 lb box', 28, true),
        ($3, 'Russet potatoes', 'Vegetables', 'Storage russets, washed and graded. Sample listing from a US farm.', 1600, '50 lb bag', 50, true),
        ($3, 'Yukon Gold potatoes', 'Vegetables', 'Buttery Yukon Gold potatoes for roasting. Sample listing from a US farm.', 1900, '25 lb bag', 32, true)`,
      [byEmail["james@topasu.demo"], byEmail["elena@topasu.demo"], byEmail["marcus@topasu.demo"]],
    );

    await client.query(
      `insert into loan_applications
        (user_id, amount_cents, purpose, farm_name, farm_location, farm_size_acres, primary_crop, years_farming, notes, status, review_note, reviewed_by, reviewed_at, is_sample)
       values
        ($1, 120000, 'Buy corn seed and fertilizer for the coming season', 'Bello Family Farm', 'Ames, Iowa', 9, 'Corn', 6, 'Sample application waiting for staff review.', 'pending', '', null, null, true),
        ($1, 65000, 'Repair an irrigation pump and buy soybean seed', 'Bello Family Farm', 'Ames, Iowa', 9, 'Soybean', 6, 'Sample application already approved.', 'approved', 'Approved as sample data. No funds were disbursed.', $2, now() - interval '12 days', true)`,
      [byEmail["amina@topasu.demo"], byEmail["admin@topasu.demo"]],
    );

    const maize = await client.query("select id, crop, variety, unit, price_cents from seed_products where variety = 'Pioneer P1197'");
    const order = await client.query(
      `insert into seed_orders
        (user_id, status, total_cents, delivery_name, delivery_phone, delivery_address, delivery_city, delivery_state, delivery_zip, payment_status, is_sample)
       values ($1, 'placed', 57800, 'Amina Bello', '+12025550104', '1840 Farm Road', 'Ames', 'Iowa', '50010', 'placeholder', true)
       returning id`,
      [byEmail["amina@topasu.demo"]],
    );
    await client.query(
      `insert into seed_order_items (order_id, product_id, crop, variety, unit, unit_price_cents, quantity)
       values ($1, $2, $3, $4, $5, $6, 2)`,
      [order.rows[0].id, maize.rows[0].id, maize.rows[0].crop, maize.rows[0].variety, maize.rows[0].unit, maize.rows[0].price_cents],
    );
    await client.query("update seed_products set stock = stock - 2 where id = $1", [maize.rows[0].id]);

    await client.query("commit");
    console.log("seed: sample data loaded");
  } else {
    console.log("seed: sample catalogue already populated");
  }

  await rotateSamplePasswords();
  await syncSampleContacts();
  await syncSampleUsdPrices();
  await syncAdminAccount();
} catch (error) {
  await client.query("rollback").catch(() => {});
  throw error;
} finally {
  await client.end();
}
