export default function LoadingState({ label = "Processing filings..." }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="h-4 w-40 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
        <div className="mt-3 h-7 w-72 animate-pulse motion-reduce:animate-none rounded bg-slate-200" />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-20 animate-pulse motion-reduce:animate-none rounded-xl bg-slate-100" />
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse motion-reduce:animate-none rounded-2xl border border-slate-200 bg-white"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="h-80 animate-pulse motion-reduce:animate-none rounded-2xl border border-slate-200 bg-white" />
        <div className="h-80 animate-pulse motion-reduce:animate-none rounded-2xl border border-slate-200 bg-white" />
      </div>

      <p className="text-center text-xs font-medium text-slate-500">{label}</p>
    </div>
  );
}