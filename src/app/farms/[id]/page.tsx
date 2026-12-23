import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactLinks } from "@/components/contact-links";
import { PageHeader, SampleBadge } from "@/components/ui";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Farm" };
  const farm = await query<{ farm_name: string }>("select farm_name from seller_profiles where user_id = $1", [id]);
  return { title: farm.rows[0]?.farm_name ?? "Farm" };
}

export default async function FarmProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const farm = await query<{
    user_id: string; farm_name: string; city: string; state: string; bio: string; is_sample: boolean;
    name: string; phone: string; whatsapp: string; facebook_url: string; instagram_url: string; x_url: string; tiktok_url: string;
  }>(
    `select p.user_id, p.farm_name, p.city, p.state, p.bio, p.is_sample,
            u.name, u.phone, u.whatsapp, u.facebook_url, u.instagram_url, u.x_url, u.tiktok_url
     from seller_profiles p
     join users u on u.id = p.user_id
     where p.user_id = $1`,
    [id],
  );
  const row = farm.rows[0];
  if (!row) notFound();

  const listings = await query<{ id: string; name: string; price_cents: number; unit: string; stock: number; is_sample: boolean }>(
    "select id, name, price_cents, unit, stock, is_sample from market_listings where seller_id = $1 and active = true order by created_at desc",
    [id],
  );

  return (
    <>
      <p><Link href="/market">Back to market</Link></p>
      <PageHeader title={row.farm_name} subtitle={`${row.city}, ${row.state}`} />
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <SampleBadge show={row.is_sample} />
      </div>
      {row.bio ? <p>{row.bio}</p> : null}
      <ContactLinks contact={{ ...row, is_sample: row.is_sample }} />
      <section className="section">
        <h2 className="section-title">Produce from this farm</h2>
        {listings.rowCount === 0 ? (
          <p className="muted">This farm has no visible listings right now.</p>
        ) : (
          <div className="list">
            {listings.rows.map((listing) => (
              <Link className="list-item" key={listing.id} href={`/market/${listing.id}`}>
                <div>
                  <strong>{listing.name}</strong>
                  <p className="muted small" style={{ margin: "4px 0 0" }}>{formatUsd(listing.price_cents)} · {listing.unit}</p>
                </div>
                <SampleBadge show={listing.is_sample} />
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
