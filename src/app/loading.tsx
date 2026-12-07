export default function Loading() {
  return (
    <div className="animate-pulse px-4 pt-4" aria-busy="true">
      <div className="h-10 rounded-xl bg-[var(--surface-2)]" />
      <div className="mt-4 space-y-3">
        <div className="h-16 rounded-lg bg-[var(--surface-2)]" />
        <div className="h-16 rounded-lg bg-[var(--surface-2)]" />
        <div className="h-16 rounded-lg bg-[var(--surface-2)]" />
        <div className="h-16 rounded-lg bg-[var(--surface-2)]" />
      </div>
    </div>
  );
}
