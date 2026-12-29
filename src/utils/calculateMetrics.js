function parseFyRange(fy) {
  if (typeof fy !== "string") return null;
  const match = /^(\d{4})[-/](\d{2,4})$/.exec(fy.trim());
  if (!match) return null;
  return Number(match[1]);
}

function formatFy(startYear) {
  const nextTwo = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${nextTwo}`;
}

export function calculateMetrics(normalized) {
  if (!normalized || !normalized.ok) {
    return {
      series: [],
      coveredYears: [],
      missingYears: [],
      latestYear: null,
      latestRevenueInr: null,
      latestProfitInr: null,
      latestMarginPct: null,
      latestRevenueGrowthPct: null,
      totalRawFilings: 0,
      uniqueFilingsCount: 0,
      duplicateCount: 0,
      revisedYearsCount: 0,
      lossYearsCount: 0,
      profitYearsCount: 0,
      eventsSummary: {
        incorporationCapitalInr: null,
        raisedCapitalInr: 0,
        directors: [],
        shareholdersLatest: null,
        loanEventsCount: 0,
      },
    };
  }

  const { filings, activeAccountsByYear, duplicates, revisionsByYear } = normalized;
  const activeEntries = Object.entries(activeAccountsByYear)
    .map(([fy, rec]) => ({ fy, startYear: parseFyRange(fy), rec }))
    .filter((x) => x.startYear !== null)
    .sort((a, b) => a.startYear - b.startYear);

  const series = [];
  const missingYears = [];

  if (activeEntries.length > 0) {
    const minYear = activeEntries[0].startYear;
    const maxYear = activeEntries[activeEntries.length - 1].startYear;
    const byStartYear = new Map(activeEntries.map((x) => [x.startYear, x]));

    for (let y = minYear; y <= maxYear; y += 1) {
      const fyLabel = formatFy(y);
      const hit = byStartYear.get(y);

      if (!hit) {
        missingYears.push(fyLabel);
        series.push({
          fy: fyLabel,
          startYear: y,
          isMissingYear: true,
          filingId: null,
          filedIso: null,
          unitRaw: null,
          isRevised: false,
          revenueInr: null,
          profitInr: null,
          marginPct: null,
          revenueDeltaInr: null,
          revenueGrowthPct: null,
          profitDeltaInr: null,
        });
        continue;
      }

      const rec = hit.rec;
      const revenueInr = rec.revenueInr;
      const profitInr = rec.profitInr;
      const marginPct =
        revenueInr !== null && revenueInr !== 0 && profitInr !== null
          ? (profitInr / revenueInr) * 100
          : null;

      series.push({
        fy: hit.fy,
        startYear: y,
        isMissingYear: false,
        filingId: rec.id,
        filedIso: rec.filedIso,
        unitRaw: rec.unitRaw,
        isRevised: rec.isRevised,
        revenueInr,
        profitInr,
        marginPct,
        revenueDeltaInr: null,
        revenueGrowthPct: null,
        profitDeltaInr: null,
      });
    }

    // Compute deltas against the immediately preceding reported FY (not across gaps as "consecutive")
    let prevReported = null;
    for (const row of series) {
      if (row.isMissingYear) continue;
      if (prevReported) {
        if (row.revenueInr !== null && prevReported.revenueInr !== null) {
          row.revenueDeltaInr = row.revenueInr - prevReported.revenueInr;
          row.revenueGrowthPct =
            prevReported.revenueInr !== 0
              ? (row.revenueDeltaInr / Math.abs(prevReported.revenueInr)) * 100
              : null;
        }
        if (row.profitInr !== null && prevReported.profitInr !== null) {
          row.profitDeltaInr = row.profitInr - prevReported.profitInr;
        }
      }
      prevReported = row;
    }
  }

  const reportedRows = series.filter((r) => !r.isMissingYear);
  const latestRow = reportedRows[reportedRows.length - 1] ?? null;

  const profitYearsCount = reportedRows.filter(
    (r) => typeof r.profitInr === "number" && r.profitInr > 0
  ).length;
  const lossYearsCount = reportedRows.filter(
    (r) => typeof r.profitInr === "number" && r.profitInr < 0
  ).length;

  // Non-financial / corporate events summary
  const directorsSet = new Set();
  let incorporationCapitalInr = null;
  let raisedCapitalInr = 0;
  let loanEventsCount = 0;
  let shareholdersLatest = null;
  let latestAnnualReturnTs = -Infinity;

  for (const f of filings) {
    if (f.isDuplicate) continue;
    const raw = f.raw || {};
    const formLower = f.form.toLowerCase();

    if (formLower.includes("incorporation")) {
      if (typeof raw.capital_inr === "number") incorporationCapitalInr = raw.capital_inr;
      if (Array.isArray(raw.directors)) raw.directors.forEach((d) => directorsSet.add(d));
    }
    if (formLower.includes("share allotment") && typeof raw.raised_inr === "number") {
      raisedCapitalInr += raw.raised_inr;
    }
    if (formLower.includes("director joined") && typeof raw.name === "string") {
      directorsSet.add(raw.name);
    }
    if (formLower.includes("director left") && typeof raw.name === "string") {
      directorsSet.delete(raw.name);
    }
    if (formLower.includes("loan")) {
      loanEventsCount += 1;
    }
    if (formLower.includes("annual return") && typeof raw.shareholders === "number") {
      const ts = f.filedTimestamp ?? -Infinity;
      if (ts >= latestAnnualReturnTs) {
        latestAnnualReturnTs = ts;
        shareholdersLatest = raw.shareholders;
      }
    }
  }

  const uniqueFilingsCount = filings.filter((f) => !f.isDuplicate).length;

  return {
    series,
    coveredYears: reportedRows.map((r) => r.fy),
    missingYears,
    latestYear: latestRow?.fy ?? null,
    latestRevenueInr: latestRow?.revenueInr ?? null,
    latestProfitInr: latestRow?.profitInr ?? null,
    latestMarginPct: latestRow?.marginPct ?? null,
    latestRevenueGrowthPct: latestRow?.revenueGrowthPct ?? null,
    totalRawFilings: filings.length,
    uniqueFilingsCount,
    duplicateCount: duplicates.length,
    revisedYearsCount: Object.keys(revisionsByYear).length,
    lossYearsCount,
    profitYearsCount,
    eventsSummary: {
      incorporationCapitalInr,
      raisedCapitalInr,
      directors: Array.from(directorsSet),
      shareholdersLatest,
      loanEventsCount,
    },
  };
}