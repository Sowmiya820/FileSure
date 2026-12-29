import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles } from "lucide-react";
import { formatInrAmount, formatPercent } from "../utils/formatCurrency";

const TONE_MAP = {
  positive: {
    rail: "bg-emerald-500",
    text: "text-emerald-700",
    icon: CheckCircle2,
    label: "Positive",
  },
  warning: {
    rail: "bg-amber-500",
    text: "text-amber-700",
    icon: AlertTriangle,
    label: "Check",
  },
  negative: {
    rail: "bg-rose-500",
    text: "text-rose-700",
    icon: AlertCircle,
    label: "Loss / Risk",
  },
};

const TH = "whitespace-nowrap px-4 py-3 font-medium";
const TD = "whitespace-nowrap px-4 py-3";
const NUM = "text-right tabular-nums";

export default function BusinessInsights({ insights = [], series = [] }) {
  const reportedRows = series.filter((row) => !row.isMissingYear);

  return (
    <section
      id="insights"
      className="scroll-mt-32 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 px-5 py-5 sm:px-6">
        <div className="flex items-start gap-3">
          <span className="rounded-lg bg-slate-900 p-2 text-white">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              Business Insights & Story
            </h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-500">
              Generated strictly from normalized filings; cautious phrasing used where causes are
              not in the JSON.
            </p>
          </div>
        </div>
        <span className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium tabular-nums text-slate-600">
          {insights.length} insight(s)
        </span>
      </header>

      <div className="p-5 sm:p-6">
        {insights.length === 0 ? (
          <div className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-600">
            <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
            No narrative insights could be generated from the current dataset.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {insights.map((item) => {
              const cfg = TONE_MAP[item.tone] ?? TONE_MAP.warning;
              const Icon = cfg.icon;
              return (
                <article
                  key={item.id}
                  className="relative overflow-hidden rounded-xl border border-slate-200 bg-white py-4 pl-6 pr-5"
                >
                  <span className={`absolute inset-y-0 left-0 w-1 ${cfg.rail}`} aria-hidden="true" />
                  <p className={`flex items-center gap-1.5 text-xs font-semibold ${cfg.text}`}>
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {cfg.label}
                  </p>
                  <h3 className="mt-2 text-base font-semibold leading-snug text-slate-900">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.body}</p>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {reportedRows.length > 0 && (
        <div className="border-t border-slate-200">
          <h3 className="px-5 pb-3 pt-5 text-base font-semibold text-slate-900 sm:px-6">
            Year-by-Year Normalized Ledger
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-y border-slate-200 bg-slate-50 text-xs text-slate-500">
                <tr>
                  <th scope="col" className={`${TH} sticky left-0 bg-slate-50 sm:pl-6`}>FY</th>
                  <th scope="col" className={TH}>Filing</th>
                  <th scope="col" className={`${TH} text-right`}>Revenue</th>
                  <th scope="col" className={`${TH} text-right`}>Profit / Loss</th>
                  <th scope="col" className={`${TH} text-right`}>Margin</th>
                  <th scope="col" className={`${TH} text-right sm:pr-6`}>YoY Rev</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {series.map((row) => (
                  <tr
                    key={row.fy}
                    className={`group ${
                      row.isMissingYear ? "bg-amber-50 text-amber-800" : "bg-white hover:bg-slate-50"
                    }`}
                  >
                    <th
                      scope="row"
                      className={`${TD} sticky left-0 font-semibold sm:pl-6 ${
                        row.isMissingYear
                          ? "bg-amber-50"
                          : "bg-white text-slate-900 group-hover:bg-slate-50"
                      }`}
                    >
                      {row.fy}
                      {row.isMissingYear ? " (Gap)" : ""}
                    </th>
                    <td className={`${TD} text-xs`}>
                      {row.isMissingYear ? "—" : row.filingId}
                      {row.isRevised ? (
                        <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">
                          Rev
                        </span>
                      ) : null}
                    </td>
                    <td className={`${TD} ${NUM} font-medium`}>
                      {row.isMissingYear
                        ? "Missing"
                        : formatInrAmount(row.revenueInr, { scale: "auto" })}
                    </td>
                    <td
                      className={`${TD} ${NUM} font-semibold ${
                        row.isMissingYear
                          ? "text-amber-800"
                          : (row.profitInr ?? 0) < 0
                            ? "text-rose-700"
                            : "text-emerald-700"
                      }`}
                    >
                      {row.isMissingYear
                        ? "—"
                        : formatInrAmount(row.profitInr, { scale: "auto", signed: true })}
                    </td>
                    <td className={`${TD} ${NUM}`}>
                      {row.isMissingYear ? "—" : formatPercent(row.marginPct, 1)}
                    </td>
                    <td className={`${TD} ${NUM} sm:pr-6`}>
                      {row.isMissingYear
                        ? "—"
                        : formatPercent(row.revenueGrowthPct, 1, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}