import Link from "next/link";
import { redirect } from "next/navigation";
import { SeedCheckoutForm } from "@/components/forms";
import { PaymentBanner } from "@/components/payment-banner";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { paymentsReady } from "@/lib/stripe";

export const metadata = { title: "Seed checkout" };

export default async function CheckoutPage() {
  const user = await requireUser(["farmer"]);
  const cart = await query<{ quantity: number; variety: string; price_cents: number }>(
    `select c.quantity, p.variety, p.price_cents
     from seed_cart_items c join seed_products p on p.id = c.product_id
     where c.user_id = $1`,
    [user.id],
  );
  if (!cart.rowCount) redirect("/cart");
  const total = cart.rows.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
  const ready = paymentsReady();

  return (
    <>
      <p><Link href="/cart">Back to cart</Link></p>
      <PageHeader title="Seed checkout" subtitle="Confirm delivery details, then pay Topasu in US dollars." />
      <PaymentBanner />
      <div className="card" style={{ marginBottom: 14 }}>
        {cart.rows.map((item) => (
          <div className="summary-line" key={item.variety}>
            <span>{item.variety} × {item.quantity}</span>
            <span>{formatUsd(item.price_cents * item.quantity)}</span>
          </div>
        ))}
        <div className="total-line"><span>Total</span><span>{formatUsd(total)}</span></div>
      </div>
      <div className="card">
        <SeedCheckoutForm name={user.name} phone={user.phone} paymentsReady={ready} />
      </div>
    </>
  );
}
