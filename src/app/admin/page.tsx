import Link from "next/link";
import { EmptyState, PageHeader, SampleBadge, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { query } from "@/lib/db";
import { formatDate, formatUsd } from "@/lib/format";

export const metadata = { title: "Loan review" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireUser(["admin"]);
  const { status } = await searchParams;
  const filter = status === "approved" || status === "rejected" || status === "pending" ? status : "pending";
  const loans = await query<{
    id: string; amount_cents: number; purpose: string; status: string; created_at: Date; is_sample: boolean; name: string; farm_name: string;
  }>(
    `select l.id, l.amount_cents, l.purpose, l.status, l.created_at, l.is_sample, u.name, l.farm_name
     from loan_applications l
     join users u on u.id = l.user_id
     where l.status = $1
     order by l.created_at asc`,
    [filter],
  );
  const counts = await query<{ status: string; count: string }>(
    "select status, count(*)::text as count from loan_applications group by status",
  );
  const countFor = (value: string) => counts.rows.find((row) => row.status === value)?.count ?? "0";

  return (
    <>
      <PageHeader title="Loan review" subtitle="Approve or reject farmer applications. Decisions are saved immediately." />
      <p><Link href="/admin/revenue">View revenue and platform fee</Link></p>
      <div className="filters">
        <Link className="chip" href="/admin" aria-current={filter === "pending" ? "true" : undefined}>Pending ({countFor("pending")})</Link>
        <Link className="chip" href="/admin?status=approved" aria-current={filter === "approved" ? "true" : undefined}>Approved ({countFor("approved")})</Link>
        <Link className="chip" href="/admin?status=rejected" aria-current={filter === "rejected" ? "true" : undefined}>Rejected ({countFor("rejected")})</Link>
      </div>
      {loans.rowCount === 0 ? (
        <EmptyState title="Nothing in this list" body="Applications will appear here when farmers submit them." />
      ) : (
        <div className="list">
          {loans.rows.map((loan) => (
            <Link className="list-item" key={loan.id} href={`/admin/loans/${loan.id}`}>
              <div>
                <strong>{loan.name}</strong>
                <p className="muted small" style={{ margin: "4px 0 0" }}>{loan.farm_name} · {formatUsd(loan.amount_cents)}</p>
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
