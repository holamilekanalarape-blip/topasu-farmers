import Link from "next/link";
import { LoanForm } from "@/components/forms";
import { PageHeader } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Apply for a loan" };

export default async function NewLoanPage() {
  await requireUser(["farmer"]);
  return (
    <>
      <p><Link href="/loans">Back to loans</Link></p>
      <PageHeader title="Apply for a farm loan" subtitle="Staff review each application. Approval does not send money from Topasu." />
      <div className="notice" role="note">
        <p style={{ margin: 0 }}>Approved loans are handled with a lending partner. Topasu does not promise funding or collect a loan payment in this app.</p>
      </div>
      <div className="card">
        <LoanForm />
      </div>
    </>
  );
}
