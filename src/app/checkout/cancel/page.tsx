import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isUuid } from "@/lib/ids";
import { cancelUnpaidOrder } from "@/lib/payments";

export const metadata = { title: "Checkout cancelled" };

export default async function CheckoutCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; order?: string }>;
}) {
  const user = await requireUser(["farmer"]);
  const { kind, order } = await searchParams;
  if ((kind !== "seed" && kind !== "market") || !order || !isUuid(order)) notFound();
  await cancelUnpaidOrder(kind, order, user.id);
  const href = kind === "seed" ? "/cart" : "/cart?tab=market";

  return (
    <>
      <PageHeader title="Checkout cancelled" subtitle="No charge was made for this attempt." />
      <div className="card">
        <p>The unpaid order was cancelled and the reserved stock was returned. You can check out again when you are ready.</p>
        <div className="stack-actions">
          <Link className="btn btn-forest" href={href}>Back to cart</Link>
          <Link className="btn btn-ghost" href={kind === "seed" ? "/orders" : "/market/orders"}>View orders</Link>
        </div>
      </div>
    </>
  );
}
