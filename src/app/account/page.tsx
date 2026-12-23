import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/app/actions";
import { PageHeader } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Account" };

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");
  return (
    <>
      <PageHeader title={user.name} subtitle={user.email} />
      <div className="card">
        <p><strong>Role:</strong> {user.role === "farmer" ? "Farmer or buyer" : user.role === "seller" ? "US seller" : "Topasu staff"}</p>
        <p><strong>Phone:</strong> {user.phone || "Not set"}</p>
        {user.role === "farmer" || user.role === "seller" ? (
          <p><Link href="/account/profile">Edit contact details</Link></p>
        ) : null}
      </div>
      <div className="list" style={{ marginTop: 14 }}>
        {user.role === "farmer" ? (
          <>
            <Link className="list-item" href="/orders"><span>Seed orders</span><span>View</span></Link>
            <Link className="list-item" href="/market/orders"><span>Market orders</span><span>View</span></Link>
            <Link className="list-item" href="/loans"><span>Loan applications</span><span>View</span></Link>
            <Link className="list-item" href="/cart"><span>Cart</span><span>View</span></Link>
          </>
        ) : null}
        {user.role === "seller" ? (
          <>
            <Link className="list-item" href="/sell"><span>Seller desk</span><span>View</span></Link>
            <Link className="list-item" href="/sell/orders"><span>Farm orders</span><span>View</span></Link>
          </>
        ) : null}
        {user.role === "admin" ? (
          <>
            <Link className="list-item" href="/admin"><span>Loan review</span><span>View</span></Link>
            <Link className="list-item" href="/admin/revenue"><span>Revenue</span><span>View</span></Link>
          </>
        ) : null}
      </div>
      <form action={logoutAction} style={{ marginTop: 18 }}>
        <button className="btn btn-ghost btn-block" type="submit">Log out</button>
      </form>
    </>
  );
}
