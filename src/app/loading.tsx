export default function Loading() {
  return (
    <div className="grid" aria-busy="true" aria-live="polite">
      <p className="muted">Loading…</p>
      <div className="skeleton" />
      <div className="skeleton" />
      <div className="skeleton" />
    </div>
  );
}
