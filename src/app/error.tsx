"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="card">
      <h1>Something went wrong</h1>
      <p className="muted">The page could not be loaded. You can try again.</p>
      <button className="btn btn-forest" type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
