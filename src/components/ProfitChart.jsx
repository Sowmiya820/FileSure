import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  formatInrAmount,
  formatPercent,
  pickChartScale,
  toScaledNumber,
} from "../utils/formatCurrency";

function ProfitTooltip({ active, payload, label, unitLabel }) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs shadow-md">
      <p className="font-semibold text-slate-900">FY {label}</p>
      {row.isMissingYear ? (
        <p className="mt-1 text-amber-700">No Accounts filing available (gap preserved).</p>
      ) : (
        <div className="mt-1.5 space-y-1 text-slate-600">
          <p>
            Net result:{" "}
            <span
              className={`font-semibold ${
                (row.profitInr ?? 0) < 0 ? "text-rose-700" : "text-emerald-700"
              }`}
            >
              {formatInrAmount(row.profitInr, { scale: "auto", signed: true })}
            </span>
          </p>
          {row.marginPct !== null && (
            <p>
              Profit margin:{" "}
              <span className="font-semibold text-slate-900">
                {formatPercent(row.marginPct, 1, true)}
              </span>
            </p>
          )}
          {row.filingId && (
            <p>
              Filing: <span className="font-mono text-slate-800">{row.filingId}</span>
              {row.isRevised ? " (Revised)" : ""}
            </p>
          )}
          <p className="text-[11px] text-slate-400">Axis unit: {unitLabel}</p>
        </div>
      )}
    </div>
  );
}

export default function ProfitChart({ series = [] }) {
  const valuesInr = series
    .filter((d) => !d.isMissingYear && typeof d.profitInr === "number")
    .map((d) => d.profitInr);

  const scale = pickChartScale(valuesInr);
  const unitLabel = scale === "crores" ? "₹ Cr" : scale === "lakhs" ? "₹ L" : "₹";

  const chartData = series.map((d) => ({
    ...d,
    profitScaled: d.isMissingYear ? null : toScaledNumber(d.profitInr, scale),
  }));

  const hasData = chartData.some((d) => typeof d.profitScaled === "number");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-900">Profit & Loss</h3>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-500">
            Green bars indicate profit; red bars indicate net loss ({unitLabel})
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Zero baseline
        </span>
      </div>

      <div className="mt-4 h-72 w-full">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
            No valid profit or loss figures available to plot.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="#e2e8f0" />
              <XAxis
                dataKey="fy"
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#cbd5e1" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v) => `${unitLabel.replace("₹ ", "")}${v}`}
                width={64}
              />
              <Tooltip content={<ProfitTooltip unitLabel={unitLabel} />} />
              <ReferenceLine y={0} stroke="#64748b" strokeWidth={1.25} />
              <Bar dataKey="profitScaled" radius={[6, 6, 0, 0]} maxBarSize={42}>
                {chartData.map((entry) => {
                  const isLoss = (entry.profitInr ?? 0) < 0;
                  return (
                    <Cell
                      key={entry.fy}
                      fill={
                        entry.isMissingYear
                          ? "transparent"
                          : isLoss
                            ? "#e11d48"
                            : "#059669"
                      }
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        Negative bars highlight loss-making financial years without converting missing filings to
        zero. Always check whether a profit dip reflects an operating downturn or a revised filing.
      </p>
    </div>
  );
}