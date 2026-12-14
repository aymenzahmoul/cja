export default function Loading() {
  return (
    <div className="mx-auto max-w-[1560px] px-1 py-4">
      <div className="mb-4 h-6 w-56 animate-pulse rounded bg-line" />
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card px-4 py-3.5">
            <div className="mb-2 h-2.5 w-24 animate-pulse rounded bg-line" />
            <div className="h-5 w-32 animate-pulse rounded bg-line" />
          </div>
        ))}
      </div>
      <div className="card p-4">
        <div className="mb-3 h-3 w-40 animate-pulse rounded bg-line" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="mb-2 h-8 w-full animate-pulse rounded bg-canvas" />
        ))}
      </div>
      <p className="mt-3 text-center text-[11px] text-muted">Chargement des données CJA ERP…</p>
    </div>
  );
}
