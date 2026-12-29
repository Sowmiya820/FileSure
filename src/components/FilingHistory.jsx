import { useEffect, useMemo, useState } from "react";
import { Check, Code2, Copy, Filter, History, X } from "lucide-react";
import { formatInrAmount } from "../utils/formatCurrency";

const PAGE_SIZE = 12;

function getStatusBadge(filing) {
  if (filing.isDuplicate) {
    return {
      label: `Duplicate (row ${filing.duplicateOfIndex + 1})`,
      cls: "bg-amber-100 text-amber-900",
    };
  }
  if (filing.supersededById) {
    return {
      label: `Superseded by ${filing.supersededById}`,
      cls: "bg-slate-200 text-slate-700",
    };
  }
  if (filing.isRevised && filing.isActiveAccount) {
    return {
      label: "Revised · Active",
      cls: "bg-emerald-100 text-emerald-800",
    };
  }
  if (filing.isActiveAccount) {
    return {
      label: "Active Accounts",
      cls: "bg-sky-100 text-sky-800",
    };
  }
  return {
    label: "Recorded",
    cls: "bg-slate-100 text-slate-600",
  };
}

function summarizeDetails(filing) {
  const raw = filing.raw || {};
  const parts = [];
  if (Array.isArray(raw.directors) && raw.directors.length > 0) {
    parts.push(`Directors: ${raw.directors.join(", ")}`);
  }
  if (typeof raw.name === "string" && raw.name.trim()) {
    parts.push(`Person: ${raw.name}`);
  }
  if (typeof raw.lender === "string" && raw.lender.trim()) {
    parts.push(`Lender: ${raw.lender}`);
  }
  if (typeof raw.capital_inr === "number") {
    parts.push(`Capital: ${formatInrAmount(raw.capital_inr, { scale: "auto" })}`);
  }
  if (typeof raw.shares === "number") {
    parts.push(`Shares: ${raw.shares.toLocaleString("en-IN")}`);
  }
  if (typeof raw.raised_inr === "number") {
    parts.push(`Raised: ${formatInrAmount(raw.raised_inr, { scale: "auto" })}`);
  }
  if (typeof raw.amount_inr === "number") {
    parts.push(`Amount: ${formatInrAmount(raw.amount_inr, { scale: "auto" })}`);
  }
  if (typeof raw.shareholders === "number") {
    parts.push(`Shareholders: ${raw.shareholders}`);
  }
  if (filing.note) {
    parts.push(`Note: ${filing.note}`);
  }
  return parts.length > 0 ? parts.join(" · ") : "—";
}

function buildRawPayload(filing) {
  if (filing.raw && typeof filing.raw === "object") {
    return filing.raw;
  }
  return {
    id: filing.id,
    form: filing.form,
    filed: filing.filedRaw ?? filing.filedIso ?? null,
    financial_year: filing.financialYear ?? null,
    unit: filing.unitRaw ?? null,
    revenue: filing.rawRevenue ?? null,
    profit: filing.rawProfit ?? null,
    ...(filing.note ? { note: filing.note } : {}),
  };
}

export default function FilingHistory({ filings = [] }) {
  const [formFilter, setFormFilter] = useState("all");
  const [fyFilter, setFyFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedFiling, setSelectedFiling] = useState(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!selectedFiling) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedFiling(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedFiling]);

  const formOptions = useMemo(() => {
    const set = new Set(filings.map((f) => f.form).filter(Boolean));
    return ["all", ...Array.from(set).sort()];
  }, [filings]);

  const fyOptions = useMemo(() => {
    const set = new Set(filings.map((f) => f.financialYear || "Non-FY"));
    return ["all", ...Array.from(set).sort()];
  }, [filings]);

  const filtered = useMemo(() => {
    return filings.filter((f) => {
      if (formFilter !== "all" && f.form !== formFilter) return false;
      const fyKey = f.financialYear || "Non-FY";
      if (fyFilter !== "all" && fyKey !== fyFilter) return false;
      if (statusFilter === "duplicate" && !f.isDuplicate) return false;
      if (statusFilter === "revised" && !f.isRevised) return false;
      if (statusFilter === "superseded" && !f.supersededById) return false;
      if (statusFilter === "active" && !f.isActiveAccount) return false;
      return true;
    });
  }, [filings, formFilter, fyFilter, statusFilter]);

  const relatedRevisions = useMemo(() => {
    if (!selectedFiling?.financialYear || selectedFiling.isDuplicate) return [];
    const sameFyAccounts = filings.filter(
      (f) =>
        !f.isDuplicate &&
        f.form?.toLowerCase() === "accounts" &&
        f.financialYear === selectedFiling.financialYear
    );
    return sameFyAccounts.length > 1 ? sameFyAccounts : [];
  }, [filings, selectedFiling]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const resetFilters = () => {
    setFormFilter("all");
    setFyFilter("all");
    setStatusFilter("all");
    setPage(1);
  };

  const openInspector = (filing) => {
    setCopied(false);
    setSelectedFiling(filing);
  };

  const handleCopyJson = async () => {
    if (!selectedFiling) return;
    const text = JSON.stringify(buildRawPayload(selectedFiling), null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      id="filings"
      className="scroll-mt-32 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5">
          <History className="mt-0.5 h-5 w-5 shrink-0 text-slate-800" />
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">Filing History</h2>
            <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-500">
              Showing {filtered.length} of {filings.length} filing rows (including corporate
              events without a financial year). Click any row to inspect raw JSON.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
            <Filter className="h-3.5 w-3.5" />
            Filters
          </span>

          <select
            value={formFilter}
            onChange={(e) => {
              setFormFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by filing form"
            className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            {formOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "all" ? "All forms" : opt}
              </option>
            ))}
          </select>

          <select
            value={fyFilter}
            onChange={(e) => {
              setFyFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by financial year"
            className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            {fyOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt === "all" ? "All FYs" : opt}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
            className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
          >
            <option value="all">All statuses</option>
            <option value="active">Active Accounts</option>
            <option value="revised">Revised</option>
            <option value="superseded">Superseded</option>
            <option value="duplicate">Duplicates</option>
          </select>

          {(formFilter !== "all" || fyFilter !== "all" || statusFilter !== "all") && (
            <button
              type="button"
              onClick={resetFilters}
              className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead>
            <tr className="bg-slate-50 text-xs text-slate-500">
              <th className="whitespace-nowrap px-3 py-3 font-medium">ID</th>
              <th className="whitespace-nowrap px-3 py-3 font-medium">Form</th>
              <th className="whitespace-nowrap px-3 py-3 font-medium">FY</th>
              <th className="whitespace-nowrap px-3 py-3 font-medium">Filed Date</th>
              <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Revenue (INR)</th>
              <th className="whitespace-nowrap px-3 py-3 text-right font-medium">Profit (INR)</th>
              <th className="whitespace-nowrap px-3 py-3 font-medium">Status</th>
              <th className="whitespace-nowrap px-3 py-3 font-medium">Details</th>
              <th className="px-3 py-3 text-right font-medium">Raw</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top text-slate-700">
            {visibleRows.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-6 text-center text-slate-500">
                  No filings match the current filters.
                </td>
              </tr>
            ) : (
              visibleRows.map((filing) => {
                const badge = getStatusBadge(filing);
                const isSelected =
                  selectedFiling &&
                  selectedFiling.id === filing.id &&
                  selectedFiling.index === filing.index;

                return (
                  <tr
                    key={`${filing.id}-${filing.index}`}
                    onClick={() => openInspector(filing)}
                    className={`cursor-pointer transition hover:bg-slate-50 ${
                      isSelected
                        ? "bg-sky-50/70"
                        : filing.isDuplicate
                          ? "bg-amber-50/30"
                          : ""
                    }`}
                  >
                    <td className="px-3 py-3 font-mono font-medium text-slate-900">
                      {filing.id}
                    </td>
                    <td className="px-3 py-3 font-medium text-slate-800">{filing.form}</td>
                    <td className="px-3 py-3">{filing.financialYear || "Non-FY"}</td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div>{filing.filedIso || filing.filedRaw || "—"}</div>
                      {filing.dateFormat !== "ISO" && filing.filedRaw && (
                        <div className="text-[11px] text-amber-700">
                          Raw: {filing.filedRaw}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap text-right tabular-nums">
                      {filing.revenueInr !== null
                        ? formatInrAmount(filing.revenueInr, { scale: "auto" })
                        : "—"}
                    </td>
                    <td
                      className={`px-3 py-3 whitespace-nowrap text-right tabular-nums ${
                        filing.profitInr !== null && filing.profitInr < 0
                          ? "font-medium text-rose-700"
                          : ""
                      }`}
                    >
                      {filing.profitInr !== null
                        ? formatInrAmount(filing.profitInr, { scale: "auto", signed: true })
                        : "—"}
                    </td>
                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="max-w-xs px-3 py-3 text-slate-600">
                      {summarizeDetails(filing)}
                    </td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openInspector(filing);
                        }}
                        aria-label={`Inspect raw JSON for ${filing.id}`}
                        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                      >
                        <Code2 className="h-3 w-3" />
                        JSON
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg border border-slate-300 px-3 py-1 font-medium disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedFiling && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
          onClick={() => setSelectedFiling(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Raw JSON for filing ${selectedFiling.id}`}
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-slate-900">
                    {selectedFiling.id}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    Row #{(selectedFiling.index ?? 0) + 1}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  {selectedFiling.form} · {selectedFiling.financialYear || "Non-FY"}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedFiling(null)}
                  aria-label="Close inspector"
                  className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 text-xs">
              <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <div className="text-[11px] text-slate-500">Raw Date / Format</div>
                  <div className="mt-0.5 font-mono text-slate-900">
                    {selectedFiling.filedRaw ?? "—"} ({selectedFiling.dateFormat || "unknown"})
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Raw Unit</div>
                  <div className="mt-0.5 font-mono text-slate-900">
                    {selectedFiling.unitRaw ?? "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Normalized Revenue</div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {selectedFiling.revenueInr !== null
                      ? formatInrAmount(selectedFiling.revenueInr, { scale: "auto" })
                      : "—"}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Normalized Profit</div>
                  <div className="mt-0.5 font-medium text-slate-900">
                    {selectedFiling.profitInr !== null
                      ? formatInrAmount(selectedFiling.profitInr, { scale: "auto", signed: true })
                      : "—"}
                  </div>
                </div>
              </div>

              {relatedRevisions.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <div className="font-semibold text-amber-950">
                    FY {selectedFiling.financialYear} Accounts Revisions
                  </div>
                  <div className="mt-2 space-y-1.5">
                    {relatedRevisions.map((rev) => (
                      <div
                        key={`${rev.id}-${rev.index}`}
                        className="flex items-center justify-between rounded-lg bg-white px-2.5 py-1.5 ring-1 ring-amber-200/80"
                      >
                        <div className="font-mono text-slate-900">
                          {rev.id}{" "}
                          <span className="font-sans text-[11px] text-slate-500">
                            ({rev.filedIso || rev.filedRaw})
                          </span>
                        </div>
                        <div className="text-right text-slate-700">
                          Rev {formatInrAmount(rev.revenueInr, { scale: "auto" })} ·{" "}
                          {rev.isActiveAccount ? "Active" : "Superseded"}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="mb-1.5 font-semibold text-slate-800">Raw JSON Payload</div>
                <pre className="overflow-x-auto rounded-xl bg-slate-950 p-3.5 font-mono text-[11px] leading-relaxed text-slate-100">
                  {JSON.stringify(buildRawPayload(selectedFiling), null, 2)}
                </pre>
              </div>
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}