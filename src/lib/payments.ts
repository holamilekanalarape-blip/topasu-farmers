import type { PoolClient } from "pg";
import { query, withTransaction } from "./db";
import { getStripe } from "./stripe";

export const PAYMENTS_COMING_SOON =
  "Payments coming soon. Checkout will open after Stripe test keys are added.";

const MAX_PENDING_ORDERS = 3;
const PENDING_ORDER_MINUTES = 35;
export const CHECKOUT_EXPIRES_SECONDS = 30 * 60;

export async function getPlatformFeePercent() {
  const result = await query<{ value: string }>(
    "select value from platform_settings where key = 'platform_fee_percent'",
  );
  const parsed = Number(result.rows[0]?.value ?? "10");
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 30) return 10;
  return parsed;
}

export function feeCentsFor(totalCents: number, feePercent: number) {
  if (totalCents <= 0 || feePercent <= 0) return 0;
  return Math.min(totalCents - 1, Math.round((totalCents * feePercent) / 100));
}

export function paymentStatusLabel(status: string) {
  if (status === "paid") return "Paid";
  if (status === "pending") return "Awaiting payment";
  if (status === "cancelled") return "Payment cancelled";
  if (status === "placeholder") return "Sample order, no charge";
  return status;
}

export async function confirmCheckoutSession(sessionId: string) {
  const stripe = getStripe();
  if (!stripe || !sessionId) return false;
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  if (session.payment_status !== "paid" || !session.id) return false;
  const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? "";
  await markCheckoutPaid(session.id, intent);
  return true;
}

export async function checkoutWebhookSeen(sessionId: string) {
  if (!sessionId) return false;
  const seen = await query(
    "select id from stripe_events where session_id = $1 and type = 'checkout.session.completed' limit 1",
    [sessionId],
  );
  return Boolean(seen.rowCount);
}

export async function markCheckoutPaid(sessionId: string, paymentIntentId: string) {
  await withTransaction(async (client) => {
    const seed = await client.query<{ id: string; payment_status: string }>(
      "select id, payment_status from seed_orders where stripe_session_id = $1 for update",
      [sessionId],
    );
    if (seed.rows[0]) {
      if (seed.rows[0].payment_status !== "paid") {
        await client.query(
          `update seed_orders
           set payment_status = 'paid', stripe_payment_intent_id = $2, status = 'placed'
           where id = $1 and payment_status <> 'paid'`,
          [seed.rows[0].id, paymentIntentId],
        );
      }
      return;
    }

    const market = await client.query<{ id: string; payment_status: string }>(
      "select id, payment_status from market_orders where stripe_session_id = $1 for update",
      [sessionId],
    );
    if (market.rows[0] && market.rows[0].payment_status !== "paid") {
      await client.query(
        `update market_orders
         set payment_status = 'paid', stripe_payment_intent_id = $2, status = 'placed', payout_status = 'pending'
         where id = $1 and payment_status <> 'paid'`,
        [market.rows[0].id, paymentIntentId],
      );
    }
  });
}

async function restoreSeedStock(client: PoolClient, orderId: string) {
  const items = await client.query<{ product_id: string | null; quantity: number }>(
    "select product_id, quantity from seed_order_items where order_id = $1",
    [orderId],
  );
  for (const item of items.rows) {
    if (!item.product_id) continue;
    await client.query("update seed_products set stock = stock + $1 where id = $2", [item.quantity, item.product_id]);
  }
}

async function restoreMarketStock(client: PoolClient, orderId: string) {
  const items = await client.query<{ listing_id: string | null; quantity: number }>(
    "select listing_id, quantity from market_order_items where order_id = $1",
    [orderId],
  );
  for (const item of items.rows) {
    if (!item.listing_id) continue;
    await client.query("update market_listings set stock = stock + $1 where id = $2", [item.quantity, item.listing_id]);
  }
}

export async function cancelUnpaidOrder(kind: "seed" | "market", orderId: string, userId: string) {
  const stripe = getStripe();
  await withTransaction(async (client) => {
    if (kind === "seed") {
      const order = await client.query<{ id: string; payment_status: string; stripe_session_id: string }>(
        "select id, payment_status, stripe_session_id from seed_orders where id = $1 and user_id = $2 for update",
        [orderId, userId],
      );
      const row = order.rows[0];
      if (!row || row.payment_status !== "pending") return;
      if (stripe && row.stripe_session_id) {
        const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
        if (session.payment_status === "paid") return;
        if (session.status === "open") {
          await stripe.checkout.sessions.expire(row.stripe_session_id).catch(() => undefined);
        }
      }
      await restoreSeedStock(client, row.id);
      await client.query(
        "update seed_orders set payment_status = 'cancelled', status = 'cancelled' where id = $1 and payment_status = 'pending'",
        [row.id],
      );
      return;
    }

    const order = await client.query<{ id: string; payment_status: string; stripe_session_id: string }>(
      "select id, payment_status, stripe_session_id from market_orders where id = $1 and buyer_id = $2 for update",
      [orderId, userId],
    );
    const row = order.rows[0];
    if (!row || row.payment_status !== "pending") return;
    if (stripe && row.stripe_session_id) {
      const session = await stripe.checkout.sessions.retrieve(row.stripe_session_id);
      if (session.payment_status === "paid") return;
      if (session.status === "open") {
        await stripe.checkout.sessions.expire(row.stripe_session_id).catch(() => undefined);
      }
    }
    await restoreMarketStock(client, row.id);
    await client.query(
      "update market_orders set payment_status = 'cancelled', status = 'cancelled' where id = $1 and payment_status = 'pending'",
      [row.id],
    );
  });
}

export async function cancelUnpaidBySession(sessionId: string) {
  await withTransaction(async (client) => {
    const seed = await client.query<{ id: string; payment_status: string }>(
      "select id, payment_status from seed_orders where stripe_session_id = $1 for update",
      [sessionId],
    );
    if (seed.rows[0]) {
      if (seed.rows[0].payment_status !== "pending") return;
      await restoreSeedStock(client, seed.rows[0].id);
      await client.query(
        "update seed_orders set payment_status = 'cancelled', status = 'cancelled' where id = $1 and payment_status = 'pending'",
        [seed.rows[0].id],
      );
      return;
    }
    const market = await client.query<{ id: string; payment_status: string }>(
      "select id, payment_status from market_orders where stripe_session_id = $1 for update",
      [sessionId],
    );
    if (!market.rows[0] || market.rows[0].payment_status !== "pending") return;
    await restoreMarketStock(client, market.rows[0].id);
    await client.query(
      "update market_orders set payment_status = 'cancelled', status = 'cancelled' where id = $1 and payment_status = 'pending'",
      [market.rows[0].id],
    );
  });
}

export async function syncConnectAccount(accountId: string) {
  const stripe = getStripe();
  if (!stripe || !accountId) return;
  const account = await stripe.accounts.retrieve(accountId);
  await query(
    `update seller_profiles
     set charges_enabled = $2, payouts_enabled = $3, details_submitted = $4, updated_at = now()
     where stripe_account_id = $1`,
    [accountId, Boolean(account.charges_enabled), Boolean(account.payouts_enabled), Boolean(account.details_submitted)],
  );
}

export async function expireStalePendingOrders(userId?: string) {
  const seed = await query<{ id: string; user_id: string; stripe_session_id: string }>(
    `select id, user_id, stripe_session_id
     from seed_orders
     where payment_status = 'pending'
       and created_at < now() - ($1 || ' minutes')::interval
       and ($2::uuid is null or user_id = $2)`,
    [String(PENDING_ORDER_MINUTES), userId ?? null],
  );
  for (const row of seed.rows) {
    await settleOrCancelStale("seed", row.id, row.user_id, row.stripe_session_id);
  }
  const market = await query<{ id: string; buyer_id: string; stripe_session_id: string }>(
    `select id, buyer_id, stripe_session_id
     from market_orders
     where payment_status = 'pending'
       and created_at < now() - ($1 || ' minutes')::interval
       and ($2::uuid is null or buyer_id = $2)`,
    [String(PENDING_ORDER_MINUTES), userId ?? null],
  );
  for (const row of market.rows) {
    await settleOrCancelStale("market", row.id, row.buyer_id, row.stripe_session_id);
  }
}

async function settleOrCancelStale(
  kind: "seed" | "market",
  orderId: string,
  userId: string,
  sessionId: string,
) {
  const stripe = getStripe();
  if (stripe && sessionId) {
    const session = await stripe.checkout.sessions.retrieve(sessionId).catch(() => null);
    if (session?.payment_status === "paid") return;
    if (session?.status === "open") {
      await stripe.checkout.sessions.expire(sessionId).catch(() => undefined);
    }
  }
  await cancelUnpaidOrder(kind, orderId, userId);
}

export async function pendingOrderCount(userId: string) {
  const result = await query<{ count: string }>(
    `select (
       (select count(*) from seed_orders where user_id = $1 and payment_status = 'pending')
       + (select count(*) from market_orders where buyer_id = $1 and payment_status = 'pending')
     )::text as count`,
    [userId],
  );
  return Number(result.rows[0]?.count ?? 0);
}

export async function assertCheckoutAllowed(userId: string) {
  await expireStalePendingOrders(userId);
  if ((await pendingOrderCount(userId)) >= MAX_PENDING_ORDERS) {
    throw new Error("pending");
  }
}

export async function sellerCanAcceptPayments(sellerId: string) {
  if (!paymentsConfiguredForSellers()) return true;
  const result = await query<{ charges_enabled: boolean }>(
    "select charges_enabled from seller_profiles where user_id = $1",
    [sellerId],
  );
  return Boolean(result.rows[0]?.charges_enabled);
}

function paymentsConfiguredForSellers() {
  return Boolean(getStripe());
}
