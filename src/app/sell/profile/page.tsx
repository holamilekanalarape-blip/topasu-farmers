import Link from "next/link";
import { SellerProfileForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";

export const metadata = { title: "Farm profile" };

export default async function SellerProfilePage() {
  const user = await requireUser(["seller"]);
  const profile = await query<{ farm_name: string; city: string; state: string; bio: string }>(
    "select farm_name, city, state, bio from seller_profiles where user_id = $1",
    [user.id],
  );
  const row = profile.rows[0];
  return (
    <>
      <p><Link href="/sell">Back to seller desk</Link></p>
      <PageHeader title="Farm profile" subtitle="This is what buyers see beside your produce." />
      <div className="card">
        <SellerProfileForm
          farmName={row?.farm_name}
          city={row?.city}
          stateName={row?.state}
          bio={row?.bio}
          name={user.name}
          phone={user.phone}
          whatsapp={user.whatsapp}
          facebook={user.facebook_url}
          instagram={user.instagram_url}
          x={user.x_url}
          tiktok={user.tiktok_url}
        />
      </div>
    </>
  );
}
