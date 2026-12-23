import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { getCurrentUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd } from "@/lib/format";

export const metadata = { title: "Farm loans" };

export default async function LoansPage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <>
        <PageHeader title="Farm loans" subtitle="Apply for support and follow each application from review to decision." />
        <div className="card">
          <p>Log in with a farmer account to apply and see your applications.</p>
          <Link className="btn btn-forest" href="/login?next=/loans">Log in</Link>
        </div>
      </>
    );
  }
  if (user.role !== "farmer") {
    return (
      <>
        <PageHeader title="Farm loans" subtitle="Loan applications are for farmer and buyer accounts." />
        <p className="muted">Switch to a farmer account to apply.</p>
      </>
    );
  }

  const loans = await query<{
    id: string; amount_cents: number; purpose: string; status: string; created_at: Date; is_sample: boolean;
  }>("select id, amount_cents, purpose, status, created_at, is_sample from loan_applications where user_id = $1 order by created_at desc", [user.id]);

  return (
    <>
      <div className="section-head">
        <PageHeader title="Your loans" subtitle="Track applications. Approved loans are handled with a lending partner." />
        <Link className="btn btn-forest" href="/loans/new">Apply</Link>
      </div>
      {loans.rowCount === 0 ? (
        <EmptyState title="No applications yet" body="Tell Topasu about your farm and what the loan is for." href="/loans/new" action="Apply for a loan" />
      ) : (
        <div className="list">
          {loans.rows.map((loan) => (
            <Link className="list-item" key={loan.id} href={`/loans/${loan.id}`}>
              <div>
                <strong>{formatUsd(loan.amount_cents)}</strong>
                <p className="muted small" style={{ margin: "4px 0 0" }}>{loan.purpose}</p>
                <p className="muted small" style={{ margin: "4px 0 0" }}>{formatDate(loan.created_at)}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <StatusPill status={loan.status} />
                <div><SampleBadge show={loan.is_sample} /></div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
