import Link from "next/link";
import { redirect } from "next/navigation";
import { MarketCheckoutForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";

export const metadata = { title: "Market checkout" };

export default async function MarketCheckoutPage() {
  const user = await requireUser(["farmer"]);
  const cart = await query<{ quantity: number; name: string; price_cents: number; farm_name: string }>(
    `select c.quantity, l.name, l.price_cents, coalesce(p.farm_name, 'US farm') as farm_name
     from market_cart_items c
     join market_listings l on l.id = c.listing_id
     left join seller_profiles p on p.user_id = l.seller_id
     where c.user_id = $1`,
    [user.id],
  );
  if (!cart.rowCount) redirect("/cart?tab=market");
  const total = cart.rows.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);

  return (
    <>
      <p><Link href="/cart?tab=market">Back to cart</Link></p>
      <PageHeader title="Produce checkout" subtitle="Order directly from the farms. Payment is not collected in this version." />
      <div className="card" style={{ marginBottom: 14 }}>
        {cart.rows.map((item) => (
          <div className="summary-line" key={`${item.farm_name}-${item.name}`}>
            <span>{item.name} × {item.quantity}<br /><span className="muted small">{item.farm_name}</span></span>
            <span>{formatUsd(item.price_cents * item.quantity)}</span>
          </div>
        ))}
        <div className="total-line"><span>Total</span><span>{formatUsd(total)}</span></div>
      </div>
      <div className="card">
        <MarketCheckoutForm name={user.name} phone={user.phone} />
      </div>
    </>
  );
}
