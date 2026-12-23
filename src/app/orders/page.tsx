import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd, shortId } from "@/lib/format";

export const metadata = { title: "Seed orders" };

export default async function OrdersPage() {
  const user = await requireUser(["farmer"]);
  const orders = await query<{ id: string; status: string; payment_status: string; total_cents: number; created_at: Date; is_sample: boolean }>(
    "select id, status, payment_status, total_cents, created_at, is_sample from seed_orders where user_id = $1 order by created_at desc",
    [user.id],
  );
  return (
    <>
      <PageHeader title="Seed orders" subtitle="Orders you have placed from the catalogue." />
      {orders.rowCount === 0 ? (
        <EmptyState title="No seed orders yet" body="When you check out, the order will appear here." href="/seeds" action="Browse seeds" />
      ) : (
        <div className="list">
          {orders.rows.map((order) => (
            <Link className="list-item" key={order.id} href={`/orders/${order.id}`}>
              <div>
                <strong>{shortId(order.id, "SEED")}</strong>
                <p className="muted small" style={{ margin: "4px 0 0" }}>{formatDate(order.created_at)}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <div>{formatUsd(order.total_cents)}</div>
                <StatusPill status={order.payment_status === "paid" ? "paid" : order.status} />
                <div><SampleBadge show={order.is_sample} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
