// Thin top-of-page banner shown when VITE_DEMO_MODE=true so visitors know the
// UI is not connected to a real backend.

export function DemoBanner() {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 px-4 py-1.5 text-xs"
      style={{
        background: "var(--accent-amber-dim)",
        color: "var(--accent-amber)",
        borderBottom: "1px solid var(--accent-amber-glow)",
      }}
    >
      <span className="font-semibold uppercase tracking-wider">Demo</span>
      <span style={{ color: "var(--text-secondary)" }}>
        No backend connected — replies are canned and changes are not persisted.
      </span>
    </div>
  );
}
