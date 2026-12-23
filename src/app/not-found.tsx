import Link from "next/link";

export default function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <p className="muted">That link does not match a page in Topasu.</p>
      <Link className="btn btn-forest" href="/">Back to home</Link>
    </div>
  );
}
