import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelCheckoutAction } from "@/app/actions";
import { PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd, shortId } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { checkoutWebhookSeen, confirmCheckoutSession, paymentStatusLabel } from "@/lib/payments";

export default async function MarketOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["farmer"]);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const order = await query<{
    id: string; status: string; total_cents: number; delivery_name: string; delivery_phone: string;
    delivery_address: string; delivery_city: string; delivery_region: string; delivery_zip: string; payment_status: string;
    platform_fee_cents: number; stripe_session_id: string; is_sample: boolean; created_at: Date;
  }>("select * from market_orders where id = $1 and buyer_id = $2", [id, user.id]);
  if (!order.rows[0]) notFound();
  if (order.rows[0].payment_status === "pending" && order.rows[0].stripe_session_id) {
    await confirmCheckoutSession(order.rows[0].stripe_session_id).catch(() => false);
    const refreshed = await query<{ payment_status: string }>("select payment_status from market_orders where id = $1", [id]);
    if (refreshed.rows[0]) order.rows[0].payment_status = refreshed.rows[0].payment_status;
  }
  const webhookSeen = order.rows[0].payment_status === "paid" ? await checkoutWebhookSeen(order.rows[0].stripe_session_id) : false;
  const items = await query<{ name: string; unit: string; unit_price_cents: number; quantity: number; farm_name: string; farm_location: string }>(
    "select name, unit, unit_price_cents, quantity, farm_name, farm_location from market_order_items where order_id = $1",
    [id],
  );
  const row = order.rows[0];
  return (
    <>
      <p><Link href="/market/orders">Back to market orders</Link></p>
      <PageHeader title={shortId(row.id, "FARM")} subtitle={formatDate(row.created_at)} />
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <StatusPill status={row.status} />
        <SampleBadge show={row.is_sample} />
      </div>
      <div className="card">
        {items.rows.map((item) => (
          <div className="summary-line" key={`${item.farm_name}-${item.name}`}>
            <span>{item.name} · {item.quantity} × {item.unit}<br /><span className="muted small">{item.farm_name}, {item.farm_location}</span></span>
            <span>{formatUsd(item.unit_price_cents * item.quantity)}</span>
          </div>
        ))}
        <div className="total-line"><span>Total</span><span>{formatUsd(row.total_cents)}</span></div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h2>Delivery</h2>
        <p>{row.delivery_name}<br />{row.delivery_phone}<br />{row.delivery_address}<br />{row.delivery_city}, {row.delivery_region} {row.delivery_zip}</p>
        <p className="notice" role="note">Payment status: {paymentStatusLabel(row.payment_status)}.</p>
        {row.payment_status === "paid" ? <p className="muted">{webhookSeen ? "Stripe webhook confirmed this payment." : "Stripe confirmed this payment."} Platform fee on this order: {formatUsd(row.platform_fee_cents)}.</p> : null}
        {row.payment_status === "pending" ? (
          <form action={cancelCheckoutAction}>
            <input type="hidden" name="kind" value="market" />
            <input type="hidden" name="orderId" value={row.id} />
            <button className="btn btn-ghost" type="submit">Cancel unpaid order</button>
          </form>
        ) : null}
      </div>
    </>
  );
}
