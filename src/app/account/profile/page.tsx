import Link from "next/link";
import { ContactProfileForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Contact details" };

export default async function AccountProfilePage() {
  const user = await requireUser(["farmer", "seller"]);
  return (
    <>
      <p><Link href="/account">Back to account</Link></p>
      <PageHeader title="Contact details" subtitle="Buyers and Topasu can use these to reach you. Social links are optional." />
      <div className="card">
        <ContactProfileForm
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
