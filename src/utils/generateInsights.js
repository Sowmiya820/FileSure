import { formatInrAmount, formatPercent } from "./formatCurrency";

export function generateInsights(normalized, metrics, issues = []) {
  const insights = [];
  if (!normalized || !normalized.ok || !metrics) {
    return insights;
  }

  const { series, latestYear, latestRevenueInr, latestProfitInr, latestMarginPct, missingYears } =
    metrics;
  const reportedRows = series.filter((r) => !r.isMissingYear);

  if (reportedRows.length === 0) {
    return [
      {
        id: "no-accounts",
        tone: "warning",
        title: "No financial accounts available",
        body: "No valid Accounts filings were found to build a revenue or profit story; manual review is required.",
      },
    ];
  }

  // 1. Latest performance & margin
  if (latestYear && latestRevenueInr !== null) {
    const revStr = formatInrAmount(latestRevenueInr, { scale: "auto" });
    const profitStr =
      latestProfitInr !== null
        ? formatInrAmount(latestProfitInr, { scale: "auto", signed: true })
        : "unavailable";
    const marginStr =
      latestMarginPct !== null ? formatPercent(latestMarginPct, 1) : "unavailable";

    insights.push({
      id: "latest-snapshot",
      tone: latestProfitInr !== null && latestProfitInr < 0 ? "warning" : "positive",
      title: `Latest reported year (${latestYear})`,
      body: `Reported revenue of ${revStr} and profit of ${profitStr} (margin: ${marginStr}).`,
    });
  }

  // 2. Revenue growth & profit-divergence observations
  for (let i = 1; i < reportedRows.length; i += 1) {
    const prev = reportedRows[i - 1];
    const curr = reportedRows[i];

    if (prev.revenueInr !== null && curr.revenueInr !== null && prev.revenueInr > 0) {
      const pct = ((curr.revenueInr - prev.revenueInr) / prev.revenueInr) * 100;
      const absPct = Math.abs(pct);

      if (absPct >= 100) {
        insights.push({
          id: `swing-${prev.fy}-${curr.fy}`,
          tone: "warning",
          title: `Large revenue shift in FY ${curr.fy}`,
          body: `Revenue changed by ${formatPercent(pct, 1, true)} compared with FY ${prev.fy}; this could suggest a major business change or a unit/entry error and requires further review.`,
        });
      } else if (pct > 5) {
        insights.push({
          id: `rev-up-${prev.fy}-${curr.fy}`,
          tone: "positive",
          title: `Revenue increased in FY ${curr.fy}`,
          body: `Revenue rose ${formatPercent(pct, 1, true)} versus FY ${prev.fy}.`,
        });
      } else if (pct < -5) {
        insights.push({
          id: `rev-down-${prev.fy}-${curr.fy}`,
          tone: "warning",
          title: `Revenue declined in FY ${curr.fy}`,
          body: `Revenue fell ${formatPercent(pct, 1, true)} versus FY ${prev.fy}; this may indicate softer demand or timing differences.`,
        });
      }

      if (
        curr.revenueInr > prev.revenueInr &&
        curr.profitInr !== null &&
        prev.profitInr !== null &&
        curr.profitInr < prev.profitInr
      ) {
        insights.push({
          id: `divergence-${prev.fy}-${curr.fy}`,
          tone: "warning",
          title: `Revenue rose while profit eased in FY ${curr.fy}`,
          body: `Higher revenue alongside lower profit compared with FY ${prev.fy} may indicate rising costs, margin pressure, or accounting adjustments.`,
        });
      }
    }

    if (curr.profitInr !== null && curr.profitInr < 0) {
      insights.push({
        id: `loss-${curr.fy}`,
        tone: "negative",
        title: `Net loss reported in FY ${curr.fy}`,
        body: `The company reported a loss of ${formatInrAmount(curr.profitInr, { scale: "auto" })} despite generating revenue; further review is warranted.`,
      });
    }
  }

  // 3. Missing years & data-quality caveats
  if (missingYears.length > 0) {
    insights.push({
      id: "missing-years",
      tone: "warning",
      title: "Gap in financial reporting",
      body: `Financial data is unavailable for FY ${missingYears.join(", ")}. Trend lines keep this gap visible rather than estimating values.`,
    });
  }

  const manualReviewCount = issues.filter((i) => i.manualReviewRequired).length;
  if (manualReviewCount > 0) {
    insights.push({
      id: "audit-caveat",
      tone: "warning",
      title: "Data reliability requires CA/manual review",
      body: `${issues.length} data-quality issue(s) were detected (${manualReviewCount} flagged for manual review), including duplicates, revisions, unit shifts, or chronology checks.`,
    });
  }

  return insights;
}