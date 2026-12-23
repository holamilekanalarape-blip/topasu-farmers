import Link from "next/link";
import type { ReactNode } from "react";
import { statusLabel } from "@/lib/format";

export function SampleNotice({ children }: { children?: ReactNode }) {
  return (
    <div className="notice" role="note">
      <span aria-hidden="true">●</span>
      <p style={{ margin: 0 }}>
        {children ?? "Sample data is shown so the app is not empty on first open. It is labelled and is not a real loan, order, or farm listing."}
      </p>
    </div>
  );
}

export function SampleBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return <span className="pill pill-sample">Sample data</span>;
}

export function StatusPill({ status }: { status: string }) {
  return <span className={`pill pill-${status}`}>{statusLabel(status)}</span>;
}

export function EmptyState({
  title,
  body,
  href,
  action,
}: {
  title: string;
  body: string;
  href?: string;
  action?: string;
}) {
  return (
    <div className="empty">
      <div className="swatch swatch-leaf" style={{ width: 64, height: 64, margin: "0 auto", borderRadius: 18 }} aria-hidden="true" />
      <h2>{title}</h2>
      <p className="muted">{body}</p>
      {href && action ? (
        <Link className="btn btn-forest" href={href}>
          {action}
        </Link>
      ) : null}
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header style={{ marginBottom: 8 }}>
      <h1 style={{ margin: "0 0 6px", fontSize: "1.8rem" }}>{title}</h1>
      {subtitle ? <p className="muted" style={{ margin: 0 }}>{subtitle}</p> : null}
    </header>
  );
}
