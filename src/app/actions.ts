"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { clearSession, createSession, getCurrentUser, homeFor, requireUser } from "@/lib/auth";
import { LIMITS, normalizePhone, parseSocial, parseWhatsapp } from "@/lib/contacts";
import { CROPS, LOAN_PURPOSES, MARKET_CATEGORIES, US_STATES } from "@/lib/constants";
import { LOAN_MAX_DOLLARS, LOAN_MIN_DOLLARS } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { ensureDatabase, query, withTransaction } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  PAYMENTS_COMING_SOON,
  CHECKOUT_EXPIRES_SECONDS,
  assertCheckoutAllowed,
  cancelUnpaidOrder,
  feeCentsFor,
  getPlatformFeePercent,
  sellerCanAcceptPayments,
  syncConnectAccount,
} from "@/lib/payments";
import {
  RATE_LIMIT_ERROR,
  clearLoginAttempts,
  clientIp,
  isRateLimited,
  progressiveDelay,
  recordAuthAttempt,
} from "@/lib/rate-limit";
import { appOrigin, getStripe, paymentsReady } from "@/lib/stripe";
import {
  allowedValue,
  emailError,
  lengthError,
  passwordError,
  phoneError,
  positiveInt,
  positiveNumber,
  required,
  safeInternalPath,
  zipError,
  type FieldErrors,
} from "@/lib/validate";

export type ActionState = {
  error?: string;
  fieldErrors?: FieldErrors;
  success?: string;
};

function text(form: FormData, key: string) {
  return String(form.get(key) ?? "").trim();
}

function fail(fieldErrors: FieldErrors, error = "Please fix the highlighted fields."): ActionState {
  return { error, fieldErrors };
}

function contactFields(form: FormData) {
  const phone = normalizePhone(text(form, "phone"));
  const whatsapp = parseWhatsapp(text(form, "whatsapp"));
  const facebook = parseSocial("facebook", text(form, "facebook"));
  const instagram = parseSocial("instagram", text(form, "instagram"));
  const x = parseSocial("x", text(form, "x"));
  const tiktok = parseSocial("tiktok", text(form, "tiktok"));
  return {
    phone,
    whatsapp: whatsapp.value,
    facebook: facebook.value,
    instagram: instagram.value,
    x: x.value,
    tiktok: tiktok.value,
    errors: {
      phone: phoneError(phone),
      whatsapp: whatsapp.error,
      facebook: facebook.error,
      instagram: instagram.error,
      x: x.error,
      tiktok: tiktok.error,
    } satisfies FieldErrors,
  };
}

function safeActionError(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "digest" in error && String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT")) {
    throw error;
  }
  const message = error instanceof Error ? error.message : "";
  const code = error && typeof error === "object" && "code" in error ? String((error as { code?: string }).code ?? "") : "";
  console.error("auth action failed", code || message.slice(0, 180));
  if (code === "42P01" || /relation .* does not exist/i.test(message)) {
    return { error: `${fallback} A required account table is missing. Please try again in a moment.` };
  }
  if (/DATABASE_URL|ECONNREFUSED|timeout|SSL|certificate/i.test(message)) {
    return { error: `${fallback} The account service could not reach the database.` };
  }
  return { error: `${fallback} Please try again.` };
}

export async function signupAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const role = text(form, "role");
  const contacts = contactFields(form);
  const fieldErrors: FieldErrors = {
    name: required(name, "Full name", LIMITS.name),
    email: emailError(email),
    password: passwordError(password),
    role: role === "farmer" || role === "seller" ? "" : "Choose whether you are a farmer or a US seller.",
    ...contacts.errors,
  };
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);

  try {
    await ensureDatabase();
    const ip = await clientIp();
    if (await isRateLimited("signup", ip, email)) return { error: RATE_LIMIT_ERROR };
    await progressiveDelay("signup", ip, email);
    await recordAuthAttempt("signup", ip, email);

    const existing = await query("select id from users where email = $1", [email]);
    if (existing.rowCount) {
      return { error: "We could not create an account with those details. Try logging in, or use a different email." };
    }

    const inserted = await query<{ id: string }>(
      `insert into users (email, password_hash, name, phone, role, whatsapp, facebook_url, instagram_url, x_url, tiktok_url)
       values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`,
      [email, await hashPassword(password), name, contacts.phone, role, contacts.whatsapp, contacts.facebook, contacts.instagram, contacts.x, contacts.tiktok],
    );
    await createSession(inserted.rows[0].id);
    redirect(role === "seller" ? "/sell/profile" : "/account/profile");
  } catch (error) {
    return safeActionError(error, "We could not create your account.");
  }
}

export async function loginAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  const fieldErrors: FieldErrors = {
    email: emailError(email),
    password: password ? lengthError(password, "Password", LIMITS.password) : "Enter your password.",
  };
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);

  try {
    await ensureDatabase();
    const ip = await clientIp();
    if (await isRateLimited("login", ip, email)) return { error: RATE_LIMIT_ERROR };
    await progressiveDelay("login", ip, email);

    const result = await query<{ id: string; password_hash: string; role: "farmer" | "seller" | "admin" }>(
      "select id, password_hash, role from users where email = $1",
      [email],
    );
    const user = result.rows[0];
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      await recordAuthAttempt("login", ip, email);
      return { error: "Email or password is incorrect." };
    }
    await clearLoginAttempts(email);
    await createSession(user.id);
    const next = safeInternalPath(text(form, "next"));
    redirect(next || homeFor(user.role));
  } catch (error) {
    return safeActionError(error, "We could not log you in.");
  }
}

export async function logoutAction() {
  await clearSession();
  redirect("/");
}

export async function applyLoanAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["farmer"]);
  const amount = text(form, "amount");
  const purpose = text(form, "purpose");
  const farmName = text(form, "farmName");
  const farmLocation = text(form, "farmLocation");
  const farmSize = text(form, "farmSize");
  const crop = text(form, "crop");
  const years = text(form, "years");
  const notes = text(form, "notes");
  const fieldErrors: FieldErrors = {
    amount: positiveInt(amount, "Loan amount", LOAN_MIN_DOLLARS, LOAN_MAX_DOLLARS),
    purpose: required(purpose, "Purpose", LIMITS.purpose),
    farmName: required(farmName, "Farm name", LIMITS.farmName),
    farmLocation: required(farmLocation, "Farm location", LIMITS.farmLocation),
    farmSize: positiveNumber(farmSize, "Farm size", 0.1, 5000),
    crop: required(crop, "Primary crop", LIMITS.crop) || allowedValue(crop, CROPS, "crop"),
    years: positiveInt(years, "Years farming", 0, 80),
  };
  if (!fieldErrors.purpose) fieldErrors.purpose = allowedValue(purpose, LOAN_PURPOSES, "purpose");
  if (notes.length > LIMITS.notes) fieldErrors.notes = `Keep notes under ${LIMITS.notes} characters.`;
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);

  const inserted = await query<{ id: string }>(
    `insert into loan_applications
      (user_id, amount_cents, purpose, farm_name, farm_location, farm_size_acres, primary_crop, years_farming, notes)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     returning id`,
    [user.id, Number(amount) * 100, purpose, farmName, farmLocation, Number(farmSize), crop, Number(years), notes],
  );
  revalidatePath("/loans");
  redirect(`/loans/${inserted.rows[0].id}`);
}

export async function reviewLoanAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireUser(["admin"]);
  const id = text(form, "id");
  if (!isUuid(id)) return { error: "This application is no longer waiting for review." };
  const decision = text(form, "decision");
  const note = text(form, "note");
  if (decision !== "approved" && decision !== "rejected") return { error: "Choose approve or reject." };
  if (note.length > LIMITS.reviewNote) {
    return fail({ note: `Keep the note under ${LIMITS.reviewNote} characters.` });
  }
  if (decision === "rejected" && note.length < 4) {
    return fail({ note: "Add a short reason so the farmer knows why the application was rejected." });
  }
  const updated = await query(
    `update loan_applications
     set status = $1, review_note = $2, reviewed_by = $3, reviewed_at = now()
     where id = $4 and status = 'pending'
     returning id`,
    [decision, note, admin.id, id],
  );
  if (!updated.rowCount) return { error: "This application is no longer waiting for review." };
  revalidatePath("/admin");
  revalidatePath(`/admin/loans/${id}`);
  revalidatePath("/loans");
  redirect(`/admin/loans/${id}`);
}

export async function addSeedToCartAction(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/seeds");
  if (user.role !== "farmer") redirect("/seeds");
  const productId = text(form, "productId");
  const quantity = Number(text(form, "quantity") || "1");
  if (!isUuid(productId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) redirect("/seeds");
  const product = await query<{ stock: number }>("select stock from seed_products where id = $1", [productId]);
  if (!product.rows[0]) redirect("/seeds");
  if (product.rows[0].stock < 1) redirect(`/seeds/${productId}?error=stock`);
  await query(
    `insert into seed_cart_items (user_id, product_id, quantity)
     values ($1, $2, $3)
     on conflict (user_id, product_id)
     do update set quantity = least(seed_cart_items.quantity + excluded.quantity, $4)`,
    [user.id, productId, Math.min(quantity, product.rows[0].stock), product.rows[0].stock],
  );
  revalidatePath("/cart");
  revalidatePath("/seeds");
  redirect("/cart");
}

export async function updateSeedCartAction(form: FormData) {
  const user = await requireUser(["farmer"]);
  const productId = text(form, "productId");
  const quantity = Number(text(form, "quantity"));
  if (!isUuid(productId)) return;
  if (!Number.isInteger(quantity) || quantity < 1) {
    await query("delete from seed_cart_items where user_id = $1 and product_id = $2", [user.id, productId]);
  } else {
    const product = await query<{ stock: number }>("select stock from seed_products where id = $1", [productId]);
    const stock = product.rows[0]?.stock ?? 0;
    if (stock < 1) {
      await query("delete from seed_cart_items where user_id = $1 and product_id = $2", [user.id, productId]);
    } else {
      await query("update seed_cart_items set quantity = $1 where user_id = $2 and product_id = $3", [
        Math.min(quantity, stock),
        user.id,
        productId,
      ]);
    }
  }
  revalidatePath("/cart");
}

export async function placeSeedOrderAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["farmer"]);
  const delivery = deliveryFields(form);
  if (delivery.error) return delivery.error;
  if (!paymentsReady()) return { error: PAYMENTS_COMING_SOON };
  const stripe = getStripe();
  if (!stripe) return { error: PAYMENTS_COMING_SOON };
  try {
    await assertCheckoutAllowed(user.id);
  } catch (error) {
    if (error instanceof Error && error.message === "pending") {
      return { error: "You already have unpaid orders waiting. Finish or cancel those before starting another checkout." };
    }
    throw error;
  }

  let orderId = "";
  try {
    const created = await withTransaction(async (client) => {
      const cart = await client.query<{
        product_id: string;
        quantity: number;
        crop: string;
        variety: string;
        unit: string;
        price_cents: number;
        stock: number;
      }>(
        `select c.product_id, c.quantity, p.crop, p.variety, p.unit, p.price_cents, p.stock
         from seed_cart_items c
         join seed_products p on p.id = c.product_id
         where c.user_id = $1
         for update of p`,
        [user.id],
      );
      if (!cart.rowCount) throw new Error("empty");
      for (const item of cart.rows) {
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) throw new Error("qty");
        if (item.quantity > item.stock) throw new Error("stock");
        if (!Number.isInteger(item.price_cents) || item.price_cents <= 0) throw new Error("price");
      }
      const total = cart.rows.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
      const order = await client.query<{ id: string }>(
        `insert into seed_orders
          (user_id, total_cents, delivery_name, delivery_phone, delivery_address, delivery_city, delivery_state, delivery_zip, payment_status, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,'pending','placed')
         returning id`,
        [user.id, total, delivery.name, delivery.phone, delivery.address, delivery.city, delivery.region, delivery.zip],
      );
      for (const item of cart.rows) {
        await client.query(
          `insert into seed_order_items (order_id, product_id, crop, variety, unit, unit_price_cents, quantity)
           values ($1,$2,$3,$4,$5,$6,$7)`,
          [order.rows[0].id, item.product_id, item.crop, item.variety, item.unit, item.price_cents, item.quantity],
        );
        await client.query("update seed_products set stock = stock - $1 where id = $2", [item.quantity, item.product_id]);
      }
      await client.query("delete from seed_cart_items where user_id = $1", [user.id]);
      return { id: order.rows[0].id, total, items: cart.rows };
    });
    orderId = created.id;

    const origin = appOrigin();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "usd",
      customer_email: user.email,
      client_reference_id: created.id,
      success_url: `${origin}/checkout/success?kind=seed&order=${created.id}`,
      cancel_url: `${origin}/checkout/cancel?kind=seed&order=${created.id}`,
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_EXPIRES_SECONDS,
      metadata: { order_id: created.id, order_kind: "seed" },
      line_items: created.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "usd",
          unit_amount: item.price_cents,
          product_data: { name: `${item.crop} ${item.variety}`.slice(0, 120) },
        },
      })),
    });
    if (!session.url) throw new Error("stripe");
    await query("update seed_orders set stripe_session_id = $1 where id = $2", [session.id, created.id]);
    revalidatePath("/cart");
    revalidatePath("/orders");
    revalidatePath("/seeds");
    redirect(session.url);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (orderId) await cancelUnpaidOrder("seed", orderId, user.id).catch(() => undefined);
    if (error instanceof Error && error.message === "empty") return { error: "Your seed cart is empty." };
    if (error instanceof Error && error.message === "stock") return { error: "Some items no longer have enough stock. Update your cart and try again." };
    if (error instanceof Error && error.message === "qty") return { error: "Check the quantities in your cart and try again." };
    if (error instanceof Error && error.message === "pending") {
      return { error: "You already have unpaid orders waiting. Finish or cancel those before starting another checkout." };
    }
    return { error: "Checkout could not start. Please try again." };
  }
}

export async function addMarketToCartAction(form: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/market");
  if (user.role !== "farmer") redirect("/market");
  const listingId = text(form, "listingId");
  const quantity = Number(text(form, "quantity") || "1");
  if (!isUuid(listingId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 1000) redirect("/market");
  const listing = await query<{ stock: number; active: boolean; seller_id: string }>(
    "select stock, active, seller_id from market_listings where id = $1",
    [listingId],
  );
  if (!listing.rows[0] || !listing.rows[0].active) redirect("/market");
  if (listing.rows[0].stock < 1) redirect(`/market/${listingId}?error=stock`);
  if (!(await sellerCanAcceptPayments(listing.rows[0].seller_id))) redirect(`/market/${listingId}?error=payouts`);
  await query(
    `insert into market_cart_items (user_id, listing_id, quantity)
     values ($1, $2, $3)
     on conflict (user_id, listing_id)
     do update set quantity = least(market_cart_items.quantity + excluded.quantity, $4)`,
    [user.id, listingId, Math.min(quantity, listing.rows[0].stock), listing.rows[0].stock],
  );
  revalidatePath("/cart");
  redirect("/cart?tab=market");
}

export async function updateMarketCartAction(form: FormData) {
  const user = await requireUser(["farmer"]);
  const listingId = text(form, "listingId");
  const quantity = Number(text(form, "quantity"));
  if (!isUuid(listingId)) return;
  if (!Number.isInteger(quantity) || quantity < 1) {
    await query("delete from market_cart_items where user_id = $1 and listing_id = $2", [user.id, listingId]);
  } else {
    const listing = await query<{ stock: number }>("select stock from market_listings where id = $1", [listingId]);
    const stock = listing.rows[0]?.stock ?? 0;
    if (stock < 1) {
      await query("delete from market_cart_items where user_id = $1 and listing_id = $2", [user.id, listingId]);
    } else {
      await query("update market_cart_items set quantity = $1 where user_id = $2 and listing_id = $3", [
        Math.min(quantity, stock),
        user.id,
        listingId,
      ]);
    }
  }
  revalidatePath("/cart");
}

export async function placeMarketOrderAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["farmer"]);
  const delivery = deliveryFields(form);
  if (delivery.error) return delivery.error;
  if (!paymentsReady()) return { error: PAYMENTS_COMING_SOON };
  const stripe = getStripe();
  if (!stripe) return { error: PAYMENTS_COMING_SOON };
  const sellerId = text(form, "sellerId");
  if (!isUuid(sellerId)) return { error: "Choose one farm to check out." };
  try {
    await assertCheckoutAllowed(user.id);
  } catch (error) {
    if (error instanceof Error && error.message === "pending") {
      return { error: "You already have unpaid orders waiting. Finish or cancel those before starting another checkout." };
    }
    throw error;
  }

  let orderId = "";
  try {
    const feePercent = await getPlatformFeePercent();
    const created = await withTransaction(async (client) => {
      const cart = await client.query<{
        listing_id: string;
        quantity: number;
        name: string;
        unit: string;
        price_cents: number;
        stock: number;
        seller_id: string;
        farm_name: string;
        city: string;
        state: string;
        active: boolean;
        charges_enabled: boolean;
        stripe_account_id: string;
      }>(
        `select c.listing_id, c.quantity, l.name, l.unit, l.price_cents, l.stock, l.seller_id, l.active,
                coalesce(p.farm_name, u.name) as farm_name, coalesce(p.city, '') as city, coalesce(p.state, '') as state,
                coalesce(p.charges_enabled, false) as charges_enabled, coalesce(p.stripe_account_id, '') as stripe_account_id
         from market_cart_items c
         join market_listings l on l.id = c.listing_id
         join users u on u.id = l.seller_id
         left join seller_profiles p on p.user_id = l.seller_id
         where c.user_id = $1 and l.seller_id = $2
         for update of l`,
        [user.id, sellerId],
      );
      if (!cart.rowCount) throw new Error("empty");
      const seller = cart.rows[0];
      if (!seller.charges_enabled || !seller.stripe_account_id) throw new Error("payouts");
      for (const item of cart.rows) {
        if (!item.active || item.quantity > item.stock) throw new Error("stock");
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) throw new Error("qty");
        if (!Number.isInteger(item.price_cents) || item.price_cents <= 0) throw new Error("price");
      }
      const total = cart.rows.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
      const feeCents = feeCentsFor(total, feePercent);
      const order = await client.query<{ id: string }>(
        `insert into market_orders
          (buyer_id, total_cents, delivery_name, delivery_phone, delivery_address, delivery_city, delivery_region, delivery_zip,
           payment_status, status, platform_fee_percent, platform_fee_cents, seller_id, payout_status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,'pending','placed',$9,$10,$11,'pending')
         returning id`,
        [user.id, total, delivery.name, delivery.phone, delivery.address, delivery.city, delivery.region, delivery.zip, feePercent, feeCents, sellerId],
      );
      for (const item of cart.rows) {
        const location = [item.city, item.state].filter(Boolean).join(", ");
        await client.query(
          `insert into market_order_items
            (order_id, listing_id, seller_id, name, unit, unit_price_cents, quantity, farm_name, farm_location)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [order.rows[0].id, item.listing_id, item.seller_id, item.name, item.unit, item.price_cents, item.quantity, item.farm_name, location],
        );
        await client.query("update market_listings set stock = stock - $1 where id = $2", [item.quantity, item.listing_id]);
      }
      await client.query("delete from market_cart_items where user_id = $1 and listing_id = any($2::uuid[])", [
        user.id,
        cart.rows.map((item) => item.listing_id),
      ]);
      return { id: order.rows[0].id, total, feeCents, accountId: seller.stripe_account_id, items: cart.rows };
    });
    orderId = created.id;

    const origin = appOrigin();
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      currency: "usd",
      customer_email: user.email,
      client_reference_id: created.id,
      success_url: `${origin}/checkout/success?kind=market&order=${created.id}`,
      cancel_url: `${origin}/checkout/cancel?kind=market&order=${created.id}`,
      expires_at: Math.floor(Date.now() / 1000) + CHECKOUT_EXPIRES_SECONDS,
      metadata: { order_id: created.id, order_kind: "market" },
      payment_intent_data: {
        application_fee_amount: created.feeCents > 0 ? created.feeCents : undefined,
        transfer_data: { destination: created.accountId },
      },
      line_items: created.items.map((item) => ({
        quantity: item.quantity,
        price_data: {
          currency: "usd",
          unit_amount: item.price_cents,
          product_data: { name: item.name.slice(0, 120) },
        },
      })),
    });
    if (!session.url) throw new Error("stripe");
    await query("update market_orders set stripe_session_id = $1 where id = $2", [session.id, created.id]);
    revalidatePath("/cart");
    revalidatePath("/market");
    revalidatePath("/market/orders");
    redirect(session.url);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    if (orderId) await cancelUnpaidOrder("market", orderId, user.id).catch(() => undefined);
    if (error instanceof Error && error.message === "empty") return { error: "Your market cart is empty for this farm." };
    if (error instanceof Error && error.message === "stock") return { error: "Some produce is no longer available in that quantity. Update your cart and try again." };
    if (error instanceof Error && error.message === "qty") return { error: "Check the quantities in your cart and try again." };
    if (error instanceof Error && error.message === "payouts") return { error: "This farm cannot accept payments yet." };
    if (error instanceof Error && error.message === "pending") {
      return { error: "You already have unpaid orders waiting. Finish or cancel those before starting another checkout." };
    }
    return { error: "Checkout could not start. Please try again." };
  }
}

export async function saveContactProfileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["farmer", "seller"]);
  const name = text(form, "name");
  const contacts = contactFields(form);
  const fieldErrors: FieldErrors = {
    name: required(name, "Full name", LIMITS.name),
    ...contacts.errors,
  };
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);
  await query(
    `update users
     set name = $1, phone = $2, whatsapp = $3, facebook_url = $4, instagram_url = $5, x_url = $6, tiktok_url = $7
     where id = $8`,
    [name, contacts.phone, contacts.whatsapp, contacts.facebook, contacts.instagram, contacts.x, contacts.tiktok, user.id],
  );
  revalidatePath("/account");
  revalidatePath("/account/profile");
  revalidatePath("/market");
  return { success: "Contact details saved." };
}

export async function saveSellerProfileAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["seller"]);
  const farmName = text(form, "farmName");
  const city = text(form, "city");
  const state = text(form, "state");
  const bio = text(form, "bio");
  const name = text(form, "name") || user.name;
  const contacts = contactFields(form);
  const fieldErrors: FieldErrors = {
    farmName: required(farmName, "Farm name", LIMITS.farmName),
    city: required(city, "City", LIMITS.city),
    state: required(state, "State", LIMITS.region) || allowedValue(state, US_STATES, "state"),
    name: required(name, "Full name", LIMITS.name),
    ...contacts.errors,
  };
  if (bio.length > LIMITS.bio) fieldErrors.bio = `Keep the farm story under ${LIMITS.bio} characters.`;
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);
  await query(
    `insert into seller_profiles (user_id, farm_name, city, state, bio, updated_at)
     values ($1,$2,$3,$4,$5, now())
     on conflict (user_id) do update
     set farm_name = excluded.farm_name, city = excluded.city, state = excluded.state, bio = excluded.bio, updated_at = now()`,
    [user.id, farmName, city, state, bio],
  );
  await query(
    `update users
     set name = $1, phone = $2, whatsapp = $3, facebook_url = $4, instagram_url = $5, x_url = $6, tiktok_url = $7
     where id = $8`,
    [name, contacts.phone, contacts.whatsapp, contacts.facebook, contacts.instagram, contacts.x, contacts.tiktok, user.id],
  );
  revalidatePath("/sell");
  revalidatePath("/market");
  revalidatePath(`/farms/${user.id}`);
  redirect("/sell");
}

export async function saveListingAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser(["seller"]);
  const profile = await query<{ charges_enabled: boolean }>(
    "select charges_enabled from seller_profiles where user_id = $1",
    [user.id],
  );
  if (!profile.rowCount) return { error: "Save your farm profile before listing produce." };
  const wantsActive = text(form, "active") !== "no";
  if (getStripe() && wantsActive && !profile.rows[0].charges_enabled) {
    return { error: "Finish Stripe payout setup before publishing a paid listing." };
  }

  const id = text(form, "id");
  if (id && !isUuid(id)) return { error: "That listing could not be updated." };
  const name = text(form, "name");
  const category = text(form, "category");
  const description = text(form, "description");
  const price = text(form, "price");
  const unit = text(form, "unit");
  const stock = text(form, "stock");
  const fieldErrors: FieldErrors = {
    name: required(name, "Product name", LIMITS.listingName),
    category: required(category, "Category", LIMITS.category) || allowedValue(category, MARKET_CATEGORIES, "category"),
    description: required(description, "Description", LIMITS.description),
    price: "",
    unit: required(unit, "Unit", LIMITS.unit),
    stock: positiveInt(stock, "Stock", 0, 100000),
  };
  const priceNumber = Number(price);
  if (!price || !Number.isFinite(priceNumber) || priceNumber <= 0) fieldErrors.price = "Enter a price greater than zero.";
  if (priceNumber > 10000) fieldErrors.price = "Enter a price of $10,000 or less.";
  if (price.length > 12) fieldErrors.price = "Enter a shorter price.";
  if (Object.values(fieldErrors).some(Boolean)) return fail(fieldErrors);

  const cents = Math.round(priceNumber * 100);
  if (id) {
    const updated = await query(
      `update market_listings
       set name=$1, category=$2, description=$3, price_cents=$4, unit=$5, stock=$6, active = $7
       where id=$8 and seller_id=$9
       returning id`,
      [name, category, description, cents, unit, Number(stock), wantsActive, id, user.id],
    );
    if (!updated.rowCount) return { error: "That listing could not be updated." };
  } else {
    await query(
      `insert into market_listings (seller_id, name, category, description, price_cents, unit, stock)
       values ($1,$2,$3,$4,$5,$6,$7)`,
      [user.id, name, category, description, cents, unit, Number(stock)],
    );
  }
  revalidatePath("/sell");
  revalidatePath("/market");
  redirect("/sell");
}

export async function cancelCheckoutAction(form: FormData) {
  const user = await requireUser(["farmer"]);
  const kind = text(form, "kind");
  const orderId = text(form, "orderId");
  if ((kind !== "seed" && kind !== "market") || !isUuid(orderId)) redirect("/account");
  await cancelUnpaidOrder(kind, orderId, user.id);
  revalidatePath("/orders");
  revalidatePath("/market/orders");
  revalidatePath("/cart");
  redirect(kind === "seed" ? `/orders/${orderId}` : `/market/orders/${orderId}`);
}

export async function startConnectOnboardingAction() {
  const user = await requireUser(["seller"]);
  const stripe = getStripe();
  if (!stripe) redirect("/sell?payments=soon");
  const profile = await query<{ farm_name: string; stripe_account_id: string }>(
    "select farm_name, stripe_account_id from seller_profiles where user_id = $1",
    [user.id],
  );
  if (!profile.rows[0]) redirect("/sell/profile");

  let accountId = profile.rows[0].stripe_account_id;
  try {
    if (!accountId) {
      const account = await stripe.accounts.create({
        type: "express",
        country: "US",
        email: user.email,
        capabilities: {
          card_payments: { requested: true },
          transfers: { requested: true },
        },
        business_profile: { name: profile.rows[0].farm_name.slice(0, 100) },
        metadata: { user_id: user.id },
      });
      accountId = account.id;
      await query("update seller_profiles set stripe_account_id = $1, updated_at = now() where user_id = $2", [accountId, user.id]);
    }

    const origin = appOrigin();
    const link = await stripe.accountLinks.create({
      account: accountId,
      refresh_url: `${origin}/sell?connect=refresh`,
      return_url: `${origin}/sell?connect=return`,
      type: "account_onboarding",
    });
    redirect(link.url);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    const code = stripeFailureCode(error);
    const setup = connectSetupNeeded(error) ? "setup" : "error";
    redirect(code ? `/sell?connect=${setup}&code=${code}` : `/sell?connect=${setup}`);
  }
}

export async function openExpressDashboardAction() {
  const user = await requireUser(["seller"]);
  const stripe = getStripe();
  if (!stripe) redirect("/sell?payments=soon");
  const profile = await query<{ stripe_account_id: string; details_submitted: boolean }>(
    "select stripe_account_id, details_submitted from seller_profiles where user_id = $1",
    [user.id],
  );
  const accountId = profile.rows[0]?.stripe_account_id;
  if (!accountId) redirect("/sell");
  try {
    await syncConnectAccount(accountId);
    const link = await stripe.accounts.createLoginLink(accountId);
    redirect(link.url);
  } catch (error) {
    if (isRedirectError(error)) throw error;
    redirect("/sell?connect=error");
  }
}

export async function savePlatformFeeAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  await requireUser(["admin"]);
  const raw = text(form, "feePercent");
  const fee = Number(raw);
  if (!Number.isInteger(fee) || fee < 0 || fee > 30) {
    return fail({ feePercent: "Enter a whole number from 0 to 30." });
  }
  await query(
    `insert into platform_settings (key, value, updated_at)
     values ('platform_fee_percent', $1, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [String(fee)],
  );
  revalidatePath("/admin");
  revalidatePath("/admin/revenue");
  return { success: `Platform fee saved at ${fee}%.` };
}

function isRedirectError(error: unknown) {
  return Boolean(error && typeof error === "object" && "digest" in error && String((error as { digest?: string }).digest).startsWith("NEXT_REDIRECT"));
}

function connectSetupNeeded(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  return /connect|platform profile|responsibilities of managing losses/i.test(message);
}

function stripeFailureCode(error: unknown) {
  if (!error || typeof error !== "object") return "";
  const code = "code" in error ? String((error as { code?: unknown }).code ?? "") : "";
  const type = "type" in error ? String((error as { type?: unknown }).type ?? "") : "";
  const value = code || type;
  return /^[a-z0-9_.]+$/i.test(value) ? value.slice(0, 80) : "";
}

function deliveryFields(form: FormData) {
  const name = text(form, "name");
  const phone = normalizePhone(text(form, "phone"));
  const address = text(form, "address");
  const city = text(form, "city");
  const region = text(form, "region");
  const zip = text(form, "zip");
  const fieldErrors: FieldErrors = {
    name: required(name, "Full name", LIMITS.name),
    phone: phoneError(phone),
    address: required(address, "Street address", LIMITS.address),
    city: required(city, "City", LIMITS.city),
    region: required(region, "State", LIMITS.region) || allowedValue(region, US_STATES, "state"),
    zip: zipError(zip),
  };
  if (Object.values(fieldErrors).some(Boolean)) {
    return { error: fail(fieldErrors), name, phone, address, city, region, zip };
  }
  return { error: null, name, phone, address, city, region, zip };
}
