import Link from "next/link";
import { redirect } from "next/navigation";
import { MarketCheckoutForm } from "@/components/forms";
import { PaymentBanner } from "@/components/payment-banner";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";
import { paymentsReady } from "@/lib/stripe";

export const metadata = { title: "Market checkout" };

export default async function MarketCheckoutPage({ searchParams }: { searchParams: Promise<{ seller?: string }> }) {
  const user = await requireUser(["farmer"]);
  const { seller } = await searchParams;
  const cart = await query<{
    quantity: number; name: string; price_cents: number; farm_name: string; seller_id: string; charges_enabled: boolean;
  }>(
    `select c.quantity, l.name, l.price_cents, l.seller_id, coalesce(p.farm_name, 'US farm') as farm_name,
            coalesce(p.charges_enabled, false) as charges_enabled
     from market_cart_items c
     join market_listings l on l.id = c.listing_id
     left join seller_profiles p on p.user_id = l.seller_id
     where c.user_id = $1`,
    [user.id],
  );
  if (!cart.rowCount) redirect("/cart?tab=market");

  const farms = new Map<string, { farm_name: string; charges_enabled: boolean; items: typeof cart.rows }>();
  for (const item of cart.rows) {
    const current = farms.get(item.seller_id) ?? { farm_name: item.farm_name, charges_enabled: item.charges_enabled, items: [] };
    current.items.push(item);
    farms.set(item.seller_id, current);
  }

  const selectedId = seller && isUuid(seller) && farms.has(seller) ? seller : farms.size === 1 ? [...farms.keys()][0] : "";
  const selected = selectedId ? farms.get(selectedId) : null;
  const ready = paymentsReady();

  return (
    <>
      <p><Link href="/cart?tab=market">Back to cart</Link></p>
      <PageHeader title="Produce checkout" subtitle="Pay one farm at a time. Prices are in US dollars." />
      <PaymentBanner />
      {farms.size > 1 && !selected ? (
        <div className="list">
          <p className="muted">Your cart has produce from more than one farm. Check out each farm separately.</p>
          {[...farms.entries()].map(([id, farm]) => {
            const total = farm.items.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
            return (
              <Link className="list-item" key={id} href={`/market/checkout?seller=${id}`}>
                <div>
                  <strong>{farm.farm_name}</strong>
                  <p className="muted small" style={{ margin: "4px 0 0" }}>{farm.items.length} item{farm.items.length === 1 ? "" : "s"}</p>
                </div>
                <span>{formatUsd(total)}</span>
              </Link>
            );
          })}
        </div>
      ) : selected ? (
        <>
          {farms.size > 1 ? <p><Link href="/market/checkout">Choose another farm</Link></p> : null}
          <div className="card" style={{ marginBottom: 14 }}>
            <p className="muted small">{selected.farm_name}</p>
            {selected.items.map((item) => (
              <div className="summary-line" key={`${item.farm_name}-${item.name}`}>
                <span>{item.name} × {item.quantity}</span>
                <span>{formatUsd(item.price_cents * item.quantity)}</span>
              </div>
            ))}
            <div className="total-line">
              <span>Total</span>
              <span>{formatUsd(selected.items.reduce((sum, item) => sum + item.price_cents * item.quantity, 0))}</span>
            </div>
          </div>
          {ready && !selected.charges_enabled ? (
            <p className="form-error" role="alert">This farm cannot accept payments yet. Remove these items or try another listing.</p>
          ) : (
            <div className="card">
              <MarketCheckoutForm name={user.name} phone={user.phone} sellerId={selectedId} paymentsReady={ready} />
            </div>
          )}
        </>
      ) : null}
    </>
  );
}
