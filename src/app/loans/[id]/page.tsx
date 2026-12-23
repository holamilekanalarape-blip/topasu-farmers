import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export default async function LoanDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser(["farmer"]);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await query<{
    amount_cents: number; purpose: string; farm_name: string; farm_location: string; farm_size_acres: string;
    primary_crop: string; years_farming: number; notes: string; status: string; review_note: string;
    is_sample: boolean; created_at: Date; reviewed_at: Date | null;
  }>("select * from loan_applications where id = $1 and user_id = $2", [id, user.id]);
  const loan = result.rows[0];
  if (!loan) notFound();

  return (
    <>
      <p><Link href="/loans">Back to loans</Link></p>
      <PageHeader title={formatUsd(loan.amount_cents)} subtitle={loan.purpose} />
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <StatusPill status={loan.status} />
        <SampleBadge show={loan.is_sample} />
      </div>
      <div className="card">
        <p><strong>Farm:</strong> {loan.farm_name}</p>
        <p><strong>Location:</strong> {loan.farm_location}</p>
        <p><strong>Size:</strong> {loan.farm_size_acres} acres</p>
        <p><strong>Crop:</strong> {loan.primary_crop}</p>
        <p><strong>Years farming:</strong> {loan.years_farming}</p>
        {loan.notes ? <p><strong>Notes:</strong> {loan.notes}</p> : null}
        <p className="muted">Submitted {formatDate(loan.created_at)}</p>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h2>Review</h2>
        {loan.status === "pending" ? (
          <p>Topasu staff have not decided yet. You can return here to see the status.</p>
        ) : (
          <>
            <p>{loan.review_note || (loan.status === "approved" ? "This application was approved." : "This application was rejected.")}</p>
            {loan.reviewed_at ? <p className="muted">Reviewed {formatDate(loan.reviewed_at)}</p> : null}
            {loan.status === "approved" ? <p className="notice" role="note">Approval is recorded here. An approved loan is handled with a lending partner. Topasu does not promise funding.</p> : null}
          </>
        )}
      </div>
    </>
  );
}
