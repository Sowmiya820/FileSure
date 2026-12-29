import { useMemo, useState } from "react";
import { CheckCircle2, ShieldAlert } from "lucide-react";

const SEVERITY_BADGE = {
  error: "bg-rose-100 text-rose-800 ring-1 ring-inset ring-rose-200",
  warning: "bg-amber-100 text-amber-900 ring-1 ring-inset ring-amber-200",
  info: "bg-sky-100 text-sky-800 ring-1 ring-inset ring-sky-200",
};

export default function DataQuality({ issues = [] }) {
  const [severityFilter, setSeverityFilter] = useState("all");
  const [onlyManualReview, setOnlyManualReview] = useState(false);

  const counts = useMemo(() => {
    let errors = 0;
    let warnings = 0;
    let manualReview = 0;
    for (const issue of issues) {
      if (issue.severity === "error") errors += 1;
      if (issue.severity === "warning") warnings += 1;
      if (issue.manualReviewRequired) manualReview += 1;
    }
    return { total: issues.length, errors, warnings, manualReview };
  }, [issues]);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      if (severityFilter !== "all" && issue.severity !== severityFilter) {
        return false;
      }
      if (onlyManualReview && !issue.manualReviewRequired) {
        return false;
      }
      return true;
    });
  }, [issues, severityFilter, onlyManualReview]);

  return (
    <section
      id="data-quality"
      className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Data Quality & Anomaly Audit
            </h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-500">
              Records are never silently deleted or zero-filled; every normalization decision is
              logged below.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
            Total: {counts.total}
          </span>
          <span className="rounded-full bg-rose-50 px-2.5 py-1 font-semibold text-rose-700">
            Errors: {counts.errors}
          </span>
          <span className="rounded-full bg-amber-50 px-2.5 py-1 font-semibold text-amber-800">
            Warnings: {counts.warnings}
          </span>
          <span className="rounded-full bg-slate-900 px-2.5 py-1 font-semibold text-white">
            Manual review: {counts.manualReview}
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <div className="flex flex-wrap gap-1.5">
          {["all", "error", "warning", "info"].map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                severityFilter === sev
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {sev}
            </button>
          ))}
        </div>

        <label className="inline-flex cursor-pointer focus-within:ring-2 focus-within:ring-slate-900 items-center gap-2 text-xs font-medium text-slate-700">
          <input
            type="checkbox"
            checked={onlyManualReview}
            onChange={(e) => setOnlyManualReview(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
          />
          Manual review required only
        </label>
      </div>

      {filteredIssues.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
          No issues match the selected filter.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead>
              <tr className="bg-slate-50 text-xs text-slate-500">
                <th className="whitespace-nowrap px-3 py-3 font-medium">Issue Type</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">FY / Filing</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Explanation</th>
                <th className="whitespace-nowrap px-3 py-3 font-medium">Action Taken</th>
                <th className="px-3 py-3 font-medium">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 align-top text-slate-700">
              {filteredIssues.map((issue) => (
                <tr key={issue.id}>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        SEVERITY_BADGE[issue.severity] ?? SEVERITY_BADGE.info
                      }`}
                    >
                      {issue.type}
                    </span>
                  </td>
                  <td className="px-3 py-3 font-mono text-slate-800">
                    <div>{issue.financialYear || "—"}</div>
                    <div className="text-[11px] text-slate-500">{issue.filingId || "—"}</div>
                  </td>
                  <td className="max-w-sm px-3 py-3 leading-relaxed">
                    {issue.explanation}
                  </td>
                  <td className="max-w-xs px-3 py-3 leading-relaxed text-slate-600">
                    {issue.actionTaken}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {issue.manualReviewRequired ? (
                      <span className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        Yes
                      </span>
                    ) : (
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        No
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}