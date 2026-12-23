import Link from "next/link";
import { PlatformFeeForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { getPlatformFeePercent } from "@/lib/payments";
import { PaymentBanner } from "@/components/payment-banner";

export const metadata = { title: "Revenue" };

export default async function AdminRevenuePage() {
  await requireUser(["admin"]);
  const feePercent = await getPlatformFeePercent();
  const seed = await query<{ total: string; count: string }>(
    `select coalesce(sum(total_cents), 0)::text as total, count(*)::text as count
     from seed_orders where payment_status = 'paid'`,
  );
  const market = await query<{ volume: string; fees: string; count: string }>(
    `select coalesce(sum(total_cents), 0)::text as volume,
            coalesce(sum(platform_fee_cents), 0)::text as fees,
            count(*)::text as count
     from market_orders where payment_status = 'paid'`,
  );
  const seedSales = Number(seed.rows[0]?.total ?? 0);
  const marketVolume = Number(market.rows[0]?.volume ?? 0);
  const platformFees = Number(market.rows[0]?.fees ?? 0);
  const platformTotal = seedSales + platformFees;

  return (
    <>
      <p><Link href="/admin">Back to loan review</Link></p>
      <PageHeader title="Revenue" subtitle="Totals come from orders Stripe has marked paid." />
      <PaymentBanner />
      <div className="grid grid-2">
        <div className="card">
          <h2>Seed sales</h2>
          <p className="price">{formatUsd(seedSales)}</p>
          <p className="muted small">{seed.rows[0]?.count ?? "0"} paid seed orders. Full payment goes to Topasu.</p>
        </div>
        <div className="card">
          <h2>Platform fees</h2>
          <p className="price">{formatUsd(platformFees)}</p>
          <p className="muted small">{market.rows[0]?.count ?? "0"} paid market orders.</p>
        </div>
        <div className="card">
          <h2>Marketplace volume</h2>
          <p className="price">{formatUsd(marketVolume)}</p>
          <p className="muted small">Buyer payments on paid farm orders, including the seller share.</p>
        </div>
        <div className="card">
          <h2>Topasu total</h2>
          <p className="price">{formatUsd(platformTotal)}</p>
          <p className="muted small">Seed sales plus platform fees collected.</p>
        </div>
      </div>
      <div className="card" style={{ marginTop: 14 }}>
        <h2>Marketplace fee</h2>
        <p className="muted">Current fee: {feePercent}%. The rate is saved on each new market order.</p>
        <PlatformFeeForm feePercent={feePercent} />
      </div>
    </>
  );
}
