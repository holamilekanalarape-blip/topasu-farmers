import Link from "next/link";
import { notFound } from "next/navigation";
import { ReviewForm } from "@/components/forms";
import { PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd } from "@/lib/format";
import { isUuid } from "@/lib/ids";

export default async function AdminLoanPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser(["admin"]);
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const result = await query<{
    id: string; amount_cents: number; purpose: string; farm_name: string; farm_location: string; farm_size_acres: string;
    primary_crop: string; years_farming: number; notes: string; status: string; review_note: string;
    is_sample: boolean; created_at: Date; name: string; email: string; phone: string;
  }>(
    `select l.*, u.name, u.email, u.phone
     from loan_applications l join users u on u.id = l.user_id
     where l.id = $1`,
    [id],
  );
  const loan = result.rows[0];
  if (!loan) notFound();

  return (
    <>
      <p><Link href="/admin">Back to review</Link></p>
      <PageHeader title={loan.name} subtitle={`${formatUsd(loan.amount_cents)} · ${loan.purpose}`} />
      <div className="meta-row" style={{ marginBottom: 12 }}>
        <StatusPill status={loan.status} />
        <SampleBadge show={loan.is_sample} />
      </div>
      <div className="card">
        <p><strong>Contact:</strong> {loan.email} · {loan.phone}</p>
        <p><strong>Farm:</strong> {loan.farm_name}, {loan.farm_location}</p>
        <p><strong>Size:</strong> {loan.farm_size_acres} acres · {loan.primary_crop} · {loan.years_farming} years</p>
        {loan.notes ? <p><strong>Farmer notes:</strong> {loan.notes}</p> : null}
        <p className="muted">Submitted {formatDate(loan.created_at)}</p>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        {loan.status === "pending" ? (
          <>
            <h2>Decision</h2>
            <p className="muted">Approving records the decision only. Approved loans are handled with a lending partner. Topasu does not send funds.</p>
            <ReviewForm id={loan.id} />
          </>
        ) : (
          <>
            <h2>Decision recorded</h2>
            <p>{loan.review_note || "No note was added."}</p>
          </>
        )}
      </div>
    </>
  );
}
