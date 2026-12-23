import Link from "next/link";
import { redirect } from "next/navigation";
import { ListingForm } from "@/components/forms";
import { PaymentBanner } from "@/components/payment-banner";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { getStripe } from "@/lib/stripe";

export const metadata = { title: "List produce" };

export default async function NewListingPage() {
  const user = await requireUser(["seller"]);
  const profile = await query<{ charges_enabled: boolean }>(
    "select charges_enabled from seller_profiles where user_id = $1",
    [user.id],
  );
  if (!profile.rowCount) redirect("/sell/profile");
  if (getStripe() && !profile.rows[0].charges_enabled) redirect("/sell");
  return (
    <>
      <p><Link href="/sell">Back to seller desk</Link></p>
      <PageHeader title="List produce" subtitle="Buyers can order this listing as soon as it is published." />
      <PaymentBanner />
      <div className="card"><ListingForm /></div>
    </>
  );
}
