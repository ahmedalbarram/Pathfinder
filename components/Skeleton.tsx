/** Placeholder shown while a page or the saved path loads. */
export function PageSkeleton({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="space-y-6">
      <div className="skeleton h-10 w-2/3 rounded-xl" />
      <div className="skeleton h-5 w-1/2 rounded-lg" />
      <div className="grid gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-40 rounded-2xl" />)}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}
