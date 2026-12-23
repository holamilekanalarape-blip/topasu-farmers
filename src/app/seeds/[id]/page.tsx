import Link from "next/link";
import { notFound } from "next/navigation";
import { addSeedToCartAction } from "@/app/actions";
import { PageHeader, SampleBadge } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) return { title: "Seed" };
  const result = await query<{ variety: string; crop: string }>(
    "select variety, crop from seed_products where id = $1",
    [id],
  );
  const seed = result.rows[0];
  return { title: seed ? `${seed.variety} · ${seed.crop}` : "Seed" };
}

export default async function SeedDetailPage({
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
    id: string; crop: string; variety: string; description: string; price_cents: number; unit: string; stock: number; accent: string; is_sample: boolean;
  }>("select id, crop, variety, description, price_cents, unit, stock, accent, is_sample from seed_products where id = $1", [id]);
  const seed = result.rows[0];
  if (!seed) notFound();
  const user = await getCurrentUser();

  return (
    <>
      <p><Link href="/seeds">Back to catalogue</Link></p>
      <div className={`swatch swatch-${seed.accent}`} style={{ height: 140, marginBottom: 16 }}>{seed.crop}</div>
      <PageHeader title={seed.variety} subtitle={`${seed.crop} · ${seed.unit}`} />
      <div className="meta-row" style={{ margin: "8px 0 12px" }}>
        <span className="price">{formatUsd(seed.price_cents)}</span>
        <SampleBadge show={seed.is_sample} />
      </div>
      <p>{seed.description}</p>
      <p className="muted">{seed.stock > 0 ? `${seed.stock} units available` : "Currently out of stock"}</p>
      {error === "stock" ? <p className="form-error" role="alert">This seed is out of stock.</p> : null}
      {user?.role === "farmer" && seed.stock > 0 ? (
        <form action={addSeedToCartAction} className="card">
          <input type="hidden" name="productId" value={seed.id} />
          <div className="field">
            <label htmlFor="quantity">Quantity</label>
            <input id="quantity" name="quantity" type="number" min={1} max={seed.stock} defaultValue={1} />
          </div>
          <button className="btn btn-forest btn-block" type="submit">Add to cart</button>
        </form>
      ) : !user ? (
        <Link className="btn btn-forest" href={`/login?next=/seeds/${seed.id}`}>Log in to order</Link>
      ) : user.role !== "farmer" ? (
        <p className="muted">Seed orders are placed from a farmer or buyer account.</p>
      ) : null}
    </>
  );
}
