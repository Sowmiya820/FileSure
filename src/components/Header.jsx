import { Building2, FileWarning, RotateCcw, Upload } from "lucide-react";

export default function Header({
  companyName,
  note,
  latestYear,
  coveredYearsCount,
  totalFilings,
  issuesCount,
  isCustomDataset,
  onUploadJson,
  onResetSample,
}) {
  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    onUploadJson?.(file);
    event.target.value = "";
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold tracking-wide text-white">
              <Building2 className="h-3.5 w-3.5" />
              FileSure Story
            </span>
            {latestYear && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                Latest FY {latestYear}
              </span>
            )}
            {typeof coveredYearsCount === "number" && (
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                {coveredYearsCount} FYs · {totalFilings ?? 0} filings
              </span>
            )}
            {issuesCount > 0 && (
              <a
                href="#data-quality"
                className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-200 hover:bg-amber-100"
              >
                <FileWarning className="h-3.5 w-3.5" />
                {issuesCount} data flags
              </a>
            )}
          </div>

          <h1 className="truncate text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            {companyName || "Company Financial Story"}
          </h1>

          {note && <p className="text-xs text-slate-500">{note}</p>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <nav
            aria-label="Section navigation"
            className="mr-1 hidden items-center gap-4 text-sm font-medium text-slate-600 xl:flex"
          >
            <a href="#overview" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 hover:text-slate-900">
              Overview
            </a>
            <a href="#charts" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 hover:text-slate-900">
              Trends
            </a>
            <a href="#insights" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 hover:text-slate-900">
              Insights
            </a>
            <a href="#data-quality" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 hover:text-slate-900">
              Quality
            </a>
            <a href="#filings" className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 hover:text-slate-900">
              Filings
            </a>
          </nav>

          <label className="inline-flex cursor-pointer focus-within:ring-2 focus-within:ring-slate-900 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
            <Upload className="h-3.5 w-3.5" />
            Load JSON
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>

          {isCustomDataset && (
            <button
              type="button"
              onClick={onResetSample}
              className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sample data
            </button>
          )}
        </div>
      </div>
    </header>
  );
}