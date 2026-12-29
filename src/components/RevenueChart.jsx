import {
  Area,
  AreaChart,
  CartesianGrid,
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

function RevenueTooltip({ active, payload, label, unitLabel }) {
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
            Revenue:{" "}
            <span className="font-semibold text-slate-900">
              {formatInrAmount(row.revenueInr, { scale: "auto" })}
            </span>
          </p>
          {row.filingId && (
            <p>
              Filing: <span className="font-mono text-slate-800">{row.filingId}</span>
              {row.isRevised ? " (Revised)" : ""}
            </p>
          )}
          {row.revenueGrowthPct !== null && (
            <p>
              YoY change:{" "}
              <span className="font-semibold text-slate-900">
                {formatPercent(row.revenueGrowthPct, 1, true)}
              </span>
            </p>
          )}
          <p className="text-[11px] text-slate-400">Axis unit: {unitLabel}</p>
        </div>
      )}
    </div>
  );
}

export default function RevenueChart({ series = [] }) {
  const valuesInr = series
    .filter((d) => !d.isMissingYear && typeof d.revenueInr === "number")
    .map((d) => d.revenueInr);

  const scale = pickChartScale(valuesInr);
  const unitLabel = scale === "crores" ? "₹ Cr" : scale === "lakhs" ? "₹ L" : "₹";

  const chartData = series.map((d) => ({
    ...d,
    revenueScaled: d.isMissingYear ? null : toScaledNumber(d.revenueInr, scale),
  }));

  const hasData = chartData.some((d) => typeof d.revenueScaled === "number");

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-900">Revenue Trend</h3>
          <p className="mt-1 max-w-prose text-sm leading-relaxed text-slate-500">
            Active Accounts filings normalized to a single INR scale ({unitLabel})
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
          Gaps preserved
        </span>
      </div>

      <div className="mt-4 h-72 w-full">
        {!hasData ? (
          <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-slate-200 text-sm text-slate-500">
            No valid revenue figures available to plot.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0f172a" stopOpacity={0.22} />
                  <stop offset="95%" stopColor="#0f172a" stopOpacity={0.02} />
                </linearGradient>
              </defs>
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
              <Tooltip content={<RevenueTooltip unitLabel={unitLabel} />} />
              <Area
                type="monotone"
                dataKey="revenueScaled"
                stroke="#0f172a"
                strokeWidth={2.25}
                fill="url(#revenueFill)"
                connectNulls={false}
                dot={{ r: 3.5, fill: "#0f172a" }}
                activeDot={{ r: 5.5 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <p className="mt-3 text-xs leading-relaxed text-slate-600">
        Missing financial years remain disconnected on the line rather than interpolated as zero.
        Extreme jumps—such as sharp drops or rebounds—should be cross-checked against unit labels
        in Data Quality before drawing conclusions.
      </p>
    </div>
  );
}