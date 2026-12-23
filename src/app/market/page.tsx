import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge, SampleNotice } from "@/components/ui";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { MARKET_CATEGORIES } from "@/lib/constants";

export const metadata = { title: "US farm market" };

export default async function MarketPage({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const listings = await query<{
    id: string; name: string; category: string; price_cents: number; unit: string; stock: number;
    is_sample: boolean; farm_name: string; city: string; state: string;
  }>(
    `select l.id, l.name, l.category, l.price_cents, l.unit, l.stock, l.is_sample, p.farm_name, p.city, p.state
     from market_listings l
     join seller_profiles p on p.user_id = l.seller_id
     where l.active = true ${category ? "and l.category = $1" : ""}
     order by l.name`,
    category ? [category] : [],
  );

  return (
    <>
      <PageHeader title="US farm market" subtitle="Produce listed directly by farmers in the United States." />
      <SampleNotice>Listings marked Sample data are examples. New seller listings appear here after a US farmer publishes them.</SampleNotice>
      <div className="filters">
        <Link className="chip" href="/market" aria-current={!category ? "true" : undefined}>All</Link>
        {MARKET_CATEGORIES.map((item) => (
          <Link key={item} className="chip" href={`/market?category=${encodeURIComponent(item)}`} aria-current={category === item ? "true" : undefined}>{item}</Link>
        ))}
      </div>
      {listings.rowCount === 0 ? (
        <EmptyState title="No produce in this category" body="Try another category or view every listing." href="/market" action="Show all produce" />
      ) : (
        <div className="grid grid-2">
          {listings.rows.map((listing) => (
            <Link key={listing.id} className="card product-card" href={`/market/${listing.id}`}>
              <div className="swatch swatch-leaf">{listing.name}</div>
              <div className="meta-row"><h2>{listing.name}</h2><SampleBadge show={listing.is_sample} /></div>
              <p className="muted small">{listing.farm_name} · {listing.city}, {listing.state}</p>
              <div className="meta-row">
                <span className="price">{formatUsd(listing.price_cents)}</span>
                <span className="muted small">{listing.stock > 0 ? `${listing.stock} available` : "Sold out"}</span>
              </div>
              <span className="muted small">{listing.unit}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
