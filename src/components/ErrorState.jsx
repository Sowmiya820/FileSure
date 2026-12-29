import { AlertOctagon, RotateCcw, Upload } from "lucide-react";

export default function ErrorState({
  title = "Unable to process filings JSON",
  message = "The supplied JSON could not be validated.",
  details = null,
  onResetSample,
  onUploadJson,
}) {
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onUploadJson?.(file);
    event.target.value = "";
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <div
        role="alert"
        className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm sm:p-8"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200">
            <AlertOctagon className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h2>
            <p className="text-sm leading-relaxed text-slate-600">{message}</p>

            {details && (
              <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-3.5 text-xs text-slate-100">
                {details}
              </pre>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-3">
              {onResetSample && (
                <button
                  type="button"
                  onClick={onResetSample}
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Load sample filings.json
                </button>
              )}

              {onUploadJson && (
                <label className="inline-flex cursor-pointer focus-within:ring-2 focus-within:ring-slate-900 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5" />
                  Try another JSON file
                  <input
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}