import { AlertTriangle, Calendar, FileCheck2, ShieldCheck, Users } from "lucide-react";
import { formatInrAmount } from "../utils/formatCurrency";

export default function CompanyOverview({
  companyName,
  metrics,
  issuesCount,
  manualReviewCount,
}) {
  if (!metrics) return null;

  const {
    coveredYears = [],
    missingYears = [],
    totalRawFilings = 0,
    uniqueFilingsCount = 0,
    duplicateCount = 0,
    revisedYearsCount = 0,
    profitYearsCount = 0,
    lossYearsCount = 0,
    eventsSummary = {},
  } = metrics;

  const firstYear = coveredYears[0] ?? null;
  const lastYear = coveredYears[coveredYears.length - 1] ?? null;

  return (
    <section
      id="overview"
      className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-3xl space-y-2">
          <p className="text-sm font-medium text-slate-500">
            Executive Summary
          </p>
          <h2 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
            How {companyName || "this company"} looks on paper
          </h2>
          <p className="text-sm leading-relaxed text-slate-600">
            {firstYear && lastYear ? (
              <>
                Accounts filings span <strong>FY {firstYear}</strong> through{" "}
                <strong>FY {lastYear}</strong> across {coveredYears.length} reported financial
                years ({profitYearsCount} profitable, {lossYearsCount} loss-making). Out of{" "}
                {totalRawFilings} raw filing rows, {uniqueFilingsCount} unique records remain after
                deduplication.
              </>
            ) : (
              "No financial-year Accounts records were available to summarize operating history."
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {issuesCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 ring-1 ring-inset ring-amber-200">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              {manualReviewCount} manual review item(s)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900 ring-1 ring-inset ring-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              No issues detected
            </span>
          )}
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 p-4">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Calendar className="h-3.5 w-3.5" />
            Reporting Coverage
          </dt>
          <dd className="mt-2 text-base font-semibold tabular-nums text-slate-900">
            {firstYear && lastYear ? `FY ${firstYear} – FY ${lastYear}` : "Unavailable"}
          </dd>
          <dd className="mt-0.5 text-xs text-slate-500">
            {missingYears.length > 0
              ? `Gap: FY ${missingYears.join(", ")}`
              : "No FY gaps detected"}
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <FileCheck2 className="h-3.5 w-3.5" />
            Filings & Revisions
          </dt>
          <dd className="mt-2 text-base font-semibold tabular-nums text-slate-900">
            {uniqueFilingsCount} unique ({duplicateCount} duplicate)
          </dd>
          <dd className="mt-0.5 text-xs text-slate-500">
            {revisedYearsCount} FY(s) with revised accounts
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <dt className="text-xs font-medium text-slate-500">Capital & Share Events</dt>
          <dd className="mt-2 text-base font-semibold tabular-nums text-slate-900">
            {formatInrAmount(eventsSummary.incorporationCapitalInr, { scale: "auto" })} initial
          </dd>
          <dd className="mt-0.5 text-xs text-slate-500">
            {formatInrAmount(eventsSummary.raisedCapitalInr, { scale: "auto" })} raised ·{" "}
            {eventsSummary.shareholdersLatest ?? "—"} shareholders
          </dd>
        </div>

        <div className="rounded-xl border border-slate-200 p-4">
          <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
            <Users className="h-3.5 w-3.5" />
            Directors & Loans
          </dt>
          <dd className="mt-2 text-base font-semibold tabular-nums text-slate-900">
            {eventsSummary.directors?.length
              ? eventsSummary.directors.join(", ")
              : "Not specified"}
          </dd>
          <dd className="mt-0.5 text-xs text-slate-500">
            {eventsSummary.loanEventsCount ?? 0} loan filing(s) recorded
          </dd>
        </div>
      </dl>
    </section>
  );
}