import Link from "next/link";
import { updateMarketCartAction, updateSeedCartAction } from "@/app/actions";
import { EmptyState, PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatNgn, formatUsd } from "@/lib/format";

export const metadata = { title: "Cart" };

export default async function CartPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const user = await requireUser(["farmer"]);
  const { tab } = await searchParams;
  const seeds = await query<{ product_id: string; quantity: number; crop: string; variety: string; unit: string; price_ngn: number; stock: number }>(
    `select c.product_id, c.quantity, p.crop, p.variety, p.unit, p.price_ngn, p.stock
     from seed_cart_items c join seed_products p on p.id = c.product_id
     where c.user_id = $1 order by p.crop`,
    [user.id],
  );
  const market = await query<{ listing_id: string; quantity: number; name: string; unit: string; price_cents: number; stock: number; farm_name: string }>(
    `select c.listing_id, c.quantity, l.name, l.unit, l.price_cents, l.stock, coalesce(p.farm_name, 'US farm') as farm_name
     from market_cart_items c
     join market_listings l on l.id = c.listing_id
     left join seller_profiles p on p.user_id = l.seller_id
     where c.user_id = $1 order by l.name`,
    [user.id],
  );
  const seedTotal = seeds.rows.reduce((sum, item) => sum + item.price_ngn * item.quantity, 0);
  const marketTotal = market.rows.reduce((sum, item) => sum + item.price_cents * item.quantity, 0);
  const showMarket = tab === "market" || (seeds.rowCount === 0 && (market.rowCount ?? 0) > 0);

  return (
    <>
      <PageHeader title="Your cart" subtitle="Seed orders are in naira. US farm orders are in dollars." />
      <div className="filters">
        <Link className="chip" href="/cart" aria-current={!showMarket ? "true" : undefined}>Seeds ({seeds.rowCount})</Link>
        <Link className="chip" href="/cart?tab=market" aria-current={showMarket ? "true" : undefined}>US market ({market.rowCount})</Link>
      </div>

      {!showMarket ? (
        seeds.rowCount === 0 ? (
          <EmptyState title="No seeds in the cart" body="Browse the catalogue and add the varieties you need." href="/seeds" action="Browse seeds" />
        ) : (
          <div className="list">
            {seeds.rows.map((item) => (
              <div className="card" key={item.product_id}>
                <div className="meta-row">
                  <div>
                    <strong>{item.variety}</strong>
                    <p className="muted small" style={{ margin: "4px 0" }}>{item.crop} · {item.unit}</p>
                  </div>
                  <span className="price">{formatNgn(item.price_ngn * item.quantity)}</span>
                </div>
                <form action={updateSeedCartAction} className="row-actions">
                  <input type="hidden" name="productId" value={item.product_id} />
                  <label className="muted small" htmlFor={`qty-${item.product_id}`}>Qty</label>
                  <input id={`qty-${item.product_id}`} name="quantity" type="number" min={0} max={item.stock} defaultValue={item.quantity} style={{ width: 80, minHeight: 48 }} />
                  <button className="btn btn-ghost" type="submit">Update</button>
                </form>
              </div>
            ))}
            <div className="card">
              <div className="total-line"><span>Seed total</span><span>{formatNgn(seedTotal)}</span></div>
              <Link className="btn btn-forest btn-block" href="/checkout">Checkout seeds</Link>
            </div>
          </div>
        )
      ) : market.rowCount === 0 ? (
        <EmptyState title="No US produce in the cart" body="Browse listings from farmers in the USA." href="/market" action="Browse the market" />
      ) : (
        <div className="list">
          {market.rows.map((item) => (
            <div className="card" key={item.listing_id}>
              <div className="meta-row">
                <div>
                  <strong>{item.name}</strong>
                  <p className="muted small" style={{ margin: "4px 0" }}>{item.farm_name} · {item.unit}</p>
                </div>
                <span className="price">{formatUsd(item.price_cents * item.quantity)}</span>
              </div>
              <form action={updateMarketCartAction} className="row-actions">
                <input type="hidden" name="listingId" value={item.listing_id} />
                <label className="muted small" htmlFor={`mqty-${item.listing_id}`}>Qty</label>
                <input id={`mqty-${item.listing_id}`} name="quantity" type="number" min={0} max={item.stock} defaultValue={item.quantity} style={{ width: 80, minHeight: 48 }} />
                <button className="btn btn-ghost" type="submit">Update</button>
              </form>
            </div>
          ))}
          <div className="card">
            <div className="total-line"><span>Market total</span><span>{formatUsd(marketTotal)}</span></div>
            <Link className="btn btn-forest btn-block" href="/market/checkout">Checkout produce</Link>
          </div>
        </div>
      )}
    </>
  );
}
