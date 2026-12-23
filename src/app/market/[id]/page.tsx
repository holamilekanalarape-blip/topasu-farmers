import Link from "next/link";
import { notFound } from "next/navigation";
import { addMarketToCartAction } from "@/app/actions";
import { ContactLinks } from "@/components/contact-links";
import { PageHeader, SampleBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Listing" };
  const result = await query<{ name: string }>("select name from market_listings where id = $1", [id]);
  return { title: result.rows[0]?.name ?? "Listing" };
}

export default async function MarketDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { error } = await searchParams;
  const result = await query<{
    id: string; name: string; category: string; description: string; price_cents: number; unit: string;
    stock: number; active: boolean; is_sample: boolean; seller_id: string; farm_name: string; city: string; state: string; bio: string;
    phone: string; whatsapp: string; facebook_url: string; instagram_url: string; x_url: string; tiktok_url: string; farm_sample: boolean;
  }>(
    `select l.id, l.name, l.category, l.description, l.price_cents, l.unit, l.stock, l.active, l.is_sample, l.seller_id,
            p.farm_name, p.city, p.state, p.bio, p.is_sample as farm_sample,
            u.phone, u.whatsapp, u.facebook_url, u.instagram_url, u.x_url, u.tiktok_url
     from market_listings l
     join seller_profiles p on p.user_id = l.seller_id
     join users u on u.id = l.seller_id
     where l.id = $1`,
    [id],
  );
  const listing = result.rows[0];
  if (!listing || !listing.active) notFound();
  const user = await getCurrentUser();

  return (
    <>
      <p><Link href="/market">Back to market</Link></p>
      <div className="swatch swatch-leaf" style={{ height: 140, marginBottom: 16 }}>{listing.name}</div>
      <PageHeader title={listing.name} subtitle={`${listing.farm_name} · ${listing.city}, ${listing.state}`} />
      <p><Link href={`/farms/${listing.seller_id}`}>View farm profile</Link></p>
      <div className="meta-row" style={{ margin: "8px 0 12px" }}>
        <span className="price">{formatUsd(listing.price_cents)} <span className="muted small">/ {listing.unit}</span></span>
        <SampleBadge show={listing.is_sample} />
      </div>
      <p>{listing.description}</p>
      {listing.bio ? <p className="muted">{listing.bio}</p> : null}
      <ContactLinks
        contact={{
          phone: listing.phone,
          whatsapp: listing.whatsapp,
          facebook_url: listing.facebook_url,
          instagram_url: listing.instagram_url,
          x_url: listing.x_url,
          tiktok_url: listing.tiktok_url,
          is_sample: listing.farm_sample,
        }}
      />
      <p className="muted">{listing.stock > 0 ? `${listing.stock} available` : "Sold out"}</p>
      {error === "stock" ? <p className="form-error" role="alert">This listing is sold out.</p> : null}
      {error === "payouts" ? <p className="form-error" role="alert">This farm cannot accept payments yet.</p> : null}
      {user?.role === "farmer" && listing.stock > 0 ? (
        <form action={addMarketToCartAction} className="card">
          <input type="hidden" name="listingId" value={listing.id} />
          <div className="field">
            <label htmlFor="quantity">Quantity</label>
            <input id="quantity" name="quantity" type="number" min={1} max={listing.stock} defaultValue={1} />
          </div>
          <button className="btn btn-forest btn-block" type="submit">Add to cart</button>
        </form>
      ) : !user ? (
        <Link className="btn btn-forest" href={`/login?next=/market/${listing.id}`}>Log in to order</Link>
      ) : user.role !== "farmer" ? (
        <p className="muted">Orders are placed from a farmer or buyer account.</p>
      ) : null}
    </>
  );
}
