import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge, SampleNotice } from "@/components/ui";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";

export const metadata = { title: "Seeds" };

export default async function SeedsPage({ searchParams }: { searchParams: Promise<{ crop?: string }> }) {
  const { crop } = await searchParams;
  const crops = await query<{ crop: string }>("select distinct crop from seed_products order by crop");
  const seeds = await query<{
    id: string; crop: string; variety: string; description: string; price_cents: number; unit: string; stock: number; accent: string; is_sample: boolean;
  }>(
    crop
      ? "select id, crop, variety, description, price_cents, unit, stock, accent, is_sample from seed_products where crop = $1 order by variety"
      : "select id, crop, variety, description, price_cents, unit, stock, accent, is_sample from seed_products order by crop, variety",
    crop ? [crop] : [],
  );

  return (
    <>
      <PageHeader title="Seed catalogue" subtitle="Seed for the coming season. Prices are in US dollars." />
      <SampleNotice>Catalogue items marked Sample data are examples for this preview.</SampleNotice>
      <div className="filters" aria-label="Filter by crop">
        <Link className="chip" href="/seeds" aria-current={!crop ? "true" : undefined}>All crops</Link>
        {crops.rows.map((row) => (
          <Link key={row.crop} className="chip" href={`/seeds?crop=${encodeURIComponent(row.crop)}`} aria-current={crop === row.crop ? "true" : undefined}>
            {row.crop}
          </Link>
        ))}
      </div>
      {seeds.rowCount === 0 ? (
        <EmptyState title="No seed in this crop" body="Try another crop, or view the full catalogue." href="/seeds" action="Show all seed" />
      ) : (
        <div className="grid grid-2">
          {seeds.rows.map((seed) => (
            <Link key={seed.id} className="card product-card" href={`/seeds/${seed.id}`}>
              <div className={`swatch swatch-${seed.accent}`}>{seed.crop}</div>
              <div className="meta-row"><h2>{seed.variety}</h2><SampleBadge show={seed.is_sample} /></div>
              <p className="muted small">{seed.description}</p>
              <div className="meta-row">
                <span className="price">{formatUsd(seed.price_cents)}</span>
                <span className="muted small">{seed.stock > 0 ? `${seed.stock} in stock` : "Out of stock"}</span>
              </div>
              <span className="muted small">{seed.unit}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
