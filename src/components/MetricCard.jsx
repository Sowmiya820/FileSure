import { Minus, TrendingDown, TrendingUp } from "lucide-react";

const TONE_STYLES = {
  neutral: {
    card: "border-slate-200 border-t-4 border-t-slate-300 bg-white",
    badge: "bg-slate-100 text-slate-700",
    icon: Minus,
  },
  positive: {
    card: "border-slate-200 border-t-4 border-t-emerald-500 bg-white",
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200",
    icon: TrendingUp,
  },
  negative: {
    card: "border-slate-200 border-t-4 border-t-rose-500 bg-white",
    badge: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200",
    icon: TrendingDown,
  },
  warning: {
    card: "border-slate-200 border-t-4 border-t-amber-500 bg-white",
    badge: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
    icon: TrendingUp,
  },
};

export default function MetricCard({
  label,
  value,
  subtext,
  badge,
  tone = "neutral",
}) {
  const style = TONE_STYLES[tone] ?? TONE_STYLES.neutral;
  const BadgeIcon = style.icon;

  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition ${style.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">
          {label}
        </p>
        {badge ? (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
          >
            <BadgeIcon className="h-3.5 w-3.5" />
            {badge}
          </span>
        ) : null}
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
        {value ?? "—"}
      </p>

      {subtext ? (
        <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
          {subtext}
        </p>
      ) : null}
    </div>
  );
}