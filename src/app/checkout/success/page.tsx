import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd, shortId } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { checkoutWebhookSeen, confirmCheckoutSession, paymentStatusLabel } from "@/lib/payments";

export const metadata = { title: "Payment received" };

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; order?: string }>;
}) {
  const user = await requireUser(["farmer"]);
  const { kind, order } = await searchParams;
  if ((kind !== "seed" && kind !== "market") || !order || !isUuid(order)) notFound();

  const result = kind === "seed"
    ? await query<{ id: string; total_cents: number; payment_status: string; stripe_session_id: string }>(
        "select id, total_cents, payment_status, stripe_session_id from seed_orders where id = $1 and user_id = $2",
        [order, user.id],
      )
    : await query<{ id: string; total_cents: number; payment_status: string; stripe_session_id: string }>(
        "select id, total_cents, payment_status, stripe_session_id from market_orders where id = $1 and buyer_id = $2",
        [order, user.id],
      );
  const row = result.rows[0];
  if (!row) notFound();
  if (row.payment_status === "pending" && row.stripe_session_id) {
    await confirmCheckoutSession(row.stripe_session_id).catch(() => false);
    const refreshed = kind === "seed"
      ? await query<{ payment_status: string }>("select payment_status from seed_orders where id = $1", [row.id])
      : await query<{ payment_status: string }>("select payment_status from market_orders where id = $1", [row.id]);
    if (refreshed.rows[0]) row.payment_status = refreshed.rows[0].payment_status;
  }
  const webhookSeen = row.payment_status === "paid" ? await checkoutWebhookSeen(row.stripe_session_id) : false;
  const href = kind === "seed" ? `/orders/${row.id}` : `/market/orders/${row.id}`;

  return (
    <>
      <PageHeader
        title={row.payment_status === "paid" ? "Payment confirmed" : "Payment submitted"}
        subtitle={`${shortId(row.id, kind === "seed" ? "SEED" : "FARM")} · ${formatUsd(row.total_cents)}`}
      />
      <div className="card">
        <p>Payment status: {paymentStatusLabel(row.payment_status)}.</p>
        {row.payment_status === "paid" ? (
          <p>{webhookSeen ? "Stripe webhook confirmed this payment." : "Stripe confirmed this payment."} You can follow the order from your account.</p>
        ) : (
          <p>Stripe is confirming the payment. This page updates after the verified webhook marks the order paid. Refresh in a moment if it still says awaiting payment.</p>
        )}
        <Link className="btn btn-forest" href={href}>View order</Link>
      </div>
    </>
  );
}
