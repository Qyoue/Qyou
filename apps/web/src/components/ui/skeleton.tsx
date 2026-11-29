/** A placeholder shaped like a list of cards, announced once as "Loading". */
export function PageSkeleton({ label = 'Loading', cards = 3 }: { label?: string; cards?: number }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p role="status" className="sr-only">
        {label}…
      </p>
      <div aria-hidden="true" className="animate-pulse space-y-4">
        <div className="h-9 w-2/3 rounded-lg bg-skeleton" />
        <div className="h-4 w-1/2 rounded bg-skeleton" />
        {Array.from({ length: cards }, (_, i) => (
          <div key={i} className="flex gap-4 rounded-card border border-line p-5">
            <div className="h-12 w-12 shrink-0 rounded-full bg-skeleton" />
            <div className="flex-1 space-y-3 pt-1">
              <div className="h-3 w-3/5 rounded bg-skeleton" />
              <div className="h-3 w-4/5 rounded bg-skeleton" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
