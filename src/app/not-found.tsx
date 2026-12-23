import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="empty">
      <h1>Page not found</h1>
      <p className="muted">That seed, farm, listing, or page is not in Topasu. Check the link, or go back to the home page.</p>
      <div className="hero-actions" style={{ justifyContent: "center" }}>
        <Link className="btn btn-forest" href="/">Back to home</Link>
        <Link className="btn btn-ghost" href="/seeds">Browse seeds</Link>
      </div>
    </div>
  );
}
