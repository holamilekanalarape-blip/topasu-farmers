import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";

export const metadata = { title: "Seller desk" };

export default async function SellPage() {
  const user = await requireUser(["seller"]);
  const profile = await query<{ farm_name: string; city: string; state: string; bio: string; is_sample: boolean }>(
    "select farm_name, city, state, bio, is_sample from seller_profiles where user_id = $1",
    [user.id],
  );
  const listings = await query<{ id: string; name: string; price_cents: number; unit: string; stock: number; active: boolean; is_sample: boolean }>(
    "select id, name, price_cents, unit, stock, active, is_sample from market_listings where seller_id = $1 order by created_at desc",
    [user.id],
  );

  if (!profile.rows[0]) {
    return (
      <>
        <PageHeader title="Seller desk" subtitle="Create your farm profile before listing produce." />
        <EmptyState title="Farm profile needed" body="Buyers see your farm name and location on every listing." href="/sell/profile" action="Create farm profile" />
      </>
    );
  }

  const farm = profile.rows[0];
  return (
    <>
      <div className="section-head">
        <PageHeader title={farm.farm_name} subtitle={`${farm.city}, ${farm.state}`} />
        <Link className="btn btn-forest" href="/sell/listings/new">List produce</Link>
      </div>
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <SampleBadge show={farm.is_sample} />
        <Link href="/sell/profile">Edit profile</Link>
      </div>
      {farm.bio ? <p className="muted">{farm.bio}</p> : null}
      {listings.rowCount === 0 ? (
        <EmptyState title="No listings yet" body="Publish produce so buyers can order from your farm." href="/sell/listings/new" action="List produce" />
      ) : (
        <div className="list">
          {listings.rows.map((listing) => (
            <Link className="list-item" key={listing.id} href={`/sell/listings/${listing.id}`}>
              <div>
                <strong>{listing.name}</strong>
                <p className="muted small" style={{ margin: "4px 0 0" }}>{formatUsd(listing.price_cents)} · {listing.unit} · {listing.stock} in stock</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className={`pill ${listing.active ? "pill-approved" : "pill-pending"}`}>{listing.active ? "Visible" : "Hidden"}</span>
                <div><SampleBadge show={listing.is_sample} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
