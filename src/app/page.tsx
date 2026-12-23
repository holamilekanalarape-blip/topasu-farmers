import Link from "next/link";
import { SampleBadge, SampleNotice } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";

export default async function HomePage() {
  const user = await getCurrentUser();
  const seeds = await query<{ id: string; crop: string; variety: string; price_cents: number; unit: string; accent: string; is_sample: boolean }>(
    "select id, crop, variety, price_cents, unit, accent, is_sample from seed_products order by crop limit 3",
  );
  const listings = await query<{ id: string; name: string; price_cents: number; unit: string; farm_name: string; state: string; is_sample: boolean }>(
    `select l.id, l.name, l.price_cents, l.unit, l.is_sample, p.farm_name, p.state
     from market_listings l
     join seller_profiles p on p.user_id = l.seller_id
     where l.active = true
     order by l.created_at desc
     limit 3`,
  );

  return (
    <>
      <section className="hero">
        <p className="eyebrow">Topasu for farmers</p>
        <h1>Loans, seeds, and a direct line to US farms.</h1>
        <p>Apply for a farm loan, order seed for the season, and buy produce listed by farmers in the United States.</p>
        <div className="hero-actions">
          {user?.role === "seller" ? (
            <Link className="btn btn-primary" href="/sell">Open seller desk</Link>
          ) : user?.role === "admin" ? (
            <Link className="btn btn-primary" href="/admin">Review loans</Link>
          ) : (
            <Link className="btn btn-primary" href={user ? "/loans/new" : "/signup"}>
              {user ? "Apply for a loan" : "Create an account"}
            </Link>
          )}
          <Link className="btn btn-ghost" href="/market" style={{ color: "white", borderColor: "rgba(255,255,255,0.35)" }}>Browse the market</Link>
        </div>
      </section>

      <SampleNotice />

      <section className="section">
        <div className="grid grid-3">
          <Link className="card product-card" href="/loans">
            <div className="swatch swatch-forest">Loans</div>
            <h2>Farm loans</h2>
            <p className="muted">Apply with your farm details and follow the review status.</p>
          </Link>
          <Link className="card product-card" href="/seeds">
            <div className="swatch swatch-gold">Seeds</div>
            <h2>Seed catalogue</h2>
            <p className="muted">Browse crop varieties, add bags to your cart, and place an order.</p>
          </Link>
          <Link className="card product-card" href="/market">
            <div className="swatch swatch-clay">USA</div>
            <h2>US farm market</h2>
            <p className="muted">Order produce listed directly by farmers in the USA.</p>
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Seeds in stock</h2>
          <Link href="/seeds">See all</Link>
        </div>
        <div className="grid grid-3">
          {seeds.rows.map((seed) => (
            <Link key={seed.id} className="card product-card" href={`/seeds/${seed.id}`}>
              <div className={`swatch swatch-${seed.accent}`}>{seed.crop}</div>
              <div className="meta-row"><strong>{seed.variety}</strong><SampleBadge show={seed.is_sample} /></div>
              <span className="price">{formatUsd(seed.price_cents)}</span>
              <span className="muted small">{seed.unit}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">From US farms</h2>
          <Link href="/market">See all</Link>
        </div>
        <div className="grid grid-3">
          {listings.rows.map((listing) => (
            <Link key={listing.id} className="card product-card" href={`/market/${listing.id}`}>
              <div className="swatch swatch-leaf">{listing.name}</div>
              <div className="meta-row"><strong>{listing.farm_name}</strong><SampleBadge show={listing.is_sample} /></div>
              <span className="muted small">{listing.state}</span>
              <span className="price">{formatUsd(listing.price_cents)}</span>
              <span className="muted small">{listing.unit}</span>
            </Link>
          ))}
        </div>
      </section>

      <p className="footer-note">Seed and market checkout use Stripe when test keys are configured. Approved loans are handled with a lending partner. Sample listings are marked.</p>
    </>
  );
}
