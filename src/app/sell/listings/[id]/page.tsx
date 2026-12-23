import Link from "next/link";
import { notFound } from "next/navigation";
import { ListingForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { isUuid } from "@/lib/ids";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["seller"]);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await query<{
    id: string; name: string; category: string; description: string; price_cents: number; unit: string; stock: number; active: boolean;
  }>("select id, name, category, description, price_cents, unit, stock, active from market_listings where id = $1 and seller_id = $2", [id, user.id]);
  const listing = result.rows[0];
  if (!listing) notFound();
  return (
    <>
      <p><Link href="/sell">Back to seller desk</Link></p>
      <PageHeader title="Edit listing" subtitle={listing.name} />
      <div className="card">
        <ListingForm
          listing={{
            id: listing.id,
            name: listing.name,
            category: listing.category,
            description: listing.description,
            price: (listing.price_cents / 100).toFixed(2),
            unit: listing.unit,
            stock: listing.stock,
            active: listing.active,
          }}
        />
      </div>
    </>
  );
}
