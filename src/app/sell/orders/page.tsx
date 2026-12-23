import { EmptyState, PageHeader, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd, shortId } from "@/lib/format";

export const metadata = { title: "Farm orders" };

export default async function SellerOrdersPage() {
  const user = await requireUser(["seller"]);
  const orders = await query<{
    order_id: string; name: string; quantity: number; unit: string; unit_price_cents: number; created_at: Date; status: string; payment_status: string; buyer_name: string;
  }>(
    `select i.order_id, i.name, i.quantity, i.unit, i.unit_price_cents, o.created_at, o.status, o.payment_status, u.name as buyer_name
     from market_order_items i
     join market_orders o on o.id = i.order_id
     join users u on u.id = o.buyer_id
     where i.seller_id = $1
     order by o.created_at desc`,
    [user.id],
  );
  return (
    <>
      <PageHeader title="Orders for your farm" subtitle="Paid orders appear after Stripe confirms the buyer payment." />
      {orders.rowCount === 0 ? (
        <EmptyState title="No orders yet" body="When a buyer orders your produce, it will show up here." href="/sell" action="View listings" />
      ) : (
        <div className="list">
          {orders.rows.map((order, index) => (
            <div className="card" key={`${order.order_id}-${index}`}>
              <div className="meta-row">
                <strong>{shortId(order.order_id, "FARM")}</strong>
                <StatusPill status={order.payment_status === "paid" ? "paid" : order.status} />
              </div>
              <p>{order.name} · {order.quantity} × {order.unit}</p>
              <p className="muted small">{order.buyer_name} · {formatDate(order.created_at)} · {formatUsd(order.unit_price_cents * order.quantity)}</p>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
