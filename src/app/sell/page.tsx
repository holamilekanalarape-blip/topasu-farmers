import Link from "next/link";
import { openExpressDashboardAction, startConnectOnboardingAction } from "@/app/actions";
import { PaymentBanner } from "@/components/payment-banner";
import { EmptyState, PageHeader, SampleBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatUsd } from "@/lib/format";
import { syncConnectAccount } from "@/lib/payments";
import { getStripe, paymentsReady } from "@/lib/stripe";

export const metadata = { title: "Seller desk" };

export default async function SellPage({ searchParams }: { searchParams: Promise<{ connect?: string; code?: string }> }) {
  const user = await requireUser(["seller"]);
  const { connect, code } = await searchParams;
  const connectCode = code && /^[a-z0-9_.]+$/i.test(code) ? code.slice(0, 80) : "";
  const profile = await query<{
    farm_name: string; city: string; state: string; bio: string; is_sample: boolean;
    stripe_account_id: string; charges_enabled: boolean; payouts_enabled: boolean; details_submitted: boolean;
  }>(
    `select farm_name, city, state, bio, is_sample, stripe_account_id, charges_enabled, payouts_enabled, details_submitted
     from seller_profiles where user_id = $1`,
    [user.id],
  );
  if (profile.rows[0]?.stripe_account_id && (connect === "return" || connect === "refresh")) {
    await syncConnectAccount(profile.rows[0].stripe_account_id).catch(() => undefined);
    const refreshed = await query<{
      farm_name: string; city: string; state: string; bio: string; is_sample: boolean;
      stripe_account_id: string; charges_enabled: boolean; payouts_enabled: boolean; details_submitted: boolean;
    }>(
      `select farm_name, city, state, bio, is_sample, stripe_account_id, charges_enabled, payouts_enabled, details_submitted
       from seller_profiles where user_id = $1`,
      [user.id],
    );
    if (refreshed.rows[0]) profile.rows[0] = refreshed.rows[0];
  }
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
  const stripeOn = Boolean(getStripe());
  const canSell = !stripeOn || farm.charges_enabled;
  return (
    <>
      <div className="section-head">
        <PageHeader title={farm.farm_name} subtitle={`${farm.city}, ${farm.state}`} />
        {canSell ? <Link className="btn btn-forest" href="/sell/listings/new">List produce</Link> : null}
      </div>
      <PaymentBanner />
      <div className="card" style={{ marginBottom: 14 }}>
        <h2>Payouts</h2>
        {!paymentsReady() ? (
          <p className="muted">Payments coming soon. You can still prepare listings. Paid checkout opens after Stripe test keys are added.</p>
        ) : (
          <>
            <p>Charges: {farm.charges_enabled ? "enabled" : "not enabled yet"}</p>
            <p>Payouts: {farm.payouts_enabled ? "enabled" : "not enabled yet"}</p>
            {connect === "setup" ? <p className="form-error" role="alert">Stripe Connect is not ready on this test account. In the Stripe Dashboard, turn on Test mode, open Connect, finish the platform profile, then try again.{connectCode ? ` Stripe code: ${connectCode}.` : ""}</p> : null}
            {connect === "error" ? <p className="form-error" role="alert">Stripe could not open payout setup. Confirm Connect is enabled on the Stripe account, then try again.{connectCode ? ` Stripe code: ${connectCode}.` : ""}</p> : null}
            <p className="muted small">
              {farm.charges_enabled
                ? "Buyers can pay for your listings. Open the Stripe Express dashboard to see payouts."
                : "Finish Stripe onboarding before you publish a paid listing. Buyers cannot pay until charges are enabled."}
            </p>
            <div className="stack-actions">
              {!farm.charges_enabled ? (
                <form action={startConnectOnboardingAction}>
                  <button className="btn btn-forest" type="submit">{farm.stripe_account_id ? "Continue Stripe setup" : "Set up payouts with Stripe"}</button>
                </form>
              ) : null}
              {farm.stripe_account_id && farm.details_submitted ? (
                <form action={openExpressDashboardAction}>
                  <button className="btn btn-ghost" type="submit">Open Stripe Express dashboard</button>
                </form>
              ) : null}
            </div>
          </>
        )}
      </div>
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <SampleBadge show={farm.is_sample} />
        <Link href="/sell/profile">Edit profile</Link>
      </div>
      {farm.bio ? <p className="muted">{farm.bio}</p> : null}
      {listings.rowCount === 0 ? (
        <EmptyState
          title="No listings yet"
          body={canSell ? "Publish produce so buyers can order from your farm." : "Finish Stripe payout setup, then publish produce."}
          href={canSell ? "/sell/listings/new" : undefined}
          action={canSell ? "List produce" : undefined}
        />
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
