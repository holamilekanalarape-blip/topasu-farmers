import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelCheckoutAction } from "@/app/actions";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { isUuid } from "@/lib/ids";
import { paymentStatusLabel } from "@/lib/payments";

export const metadata = { title: "Checkout cancelled" };

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; order?: string }>;
}) {
  const user = await requireUser(["farmer"]);
  const { kind, order } = await searchParams;
  if ((kind !== "seed" && kind !== "market") || !order || !isUuid(order)) notFound();

  const result = kind === "seed"
    ? await query<{ payment_status: string }>(
        "select payment_status from seed_orders where id = $1 and user_id = $2",
        [order, user.id],
      )
    : await query<{ payment_status: string }>(
        "select payment_status from market_orders where id = $1 and buyer_id = $2",
        [order, user.id],
      );
  const row = result.rows[0];
  if (!row) notFound();
  const orderHref = kind === "seed" ? `/orders/${order}` : `/market/orders/${order}`;
  const cartHref = kind === "seed" ? "/cart" : "/cart?tab=market";

  return (
    <>
      <PageHeader
        title={row.payment_status === "pending" ? "Checkout not completed" : "Checkout cancelled"}
        subtitle="No charge was made for this attempt."
      />
      <div className="card">
        <p>Payment status: {paymentStatusLabel(row.payment_status)}.</p>
        {row.payment_status === "pending" ? (
          <>
            <p>This unpaid order is still holding stock. Cancel it to release the items, or leave it and Stripe will expire the checkout session.</p>
            <form action={cancelCheckoutAction}>
              <input type="hidden" name="kind" value={kind} />
              <input type="hidden" name="orderId" value={order} />
              <button className="btn btn-forest" type="submit">Cancel unpaid order</button>
            </form>
          </>
        ) : (
          <p>This order is no longer waiting for payment.</p>
        )}
        <div className="stack-actions">
          <Link className="btn btn-ghost" href={cartHref}>Back to cart</Link>
          <Link className="btn btn-ghost" href={orderHref}>View order</Link>
        </div>
      </div>
    </>
  );
}
