const UNIT_TO_INR = {
  rupee: 1,
  rupees: 1,
  inr: 1,
  lakh: 100_000,
  lakhs: 100_000,
  lac: 100_000,
  lacs: 100_000,
  crore: 10_000_000,
  crores: 10_000_000,
};

export function normalizeUnitName(unit) {
  if (typeof unit !== "string") return null;
  const cleaned = unit.trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(UNIT_TO_INR, cleaned) ? cleaned : null;
}

export function parseFilingDate(rawDate) {
  if (typeof rawDate !== "string") {
    return { iso: null, timestamp: null, format: "missing", isValid: false };
  }
  const trimmed = rawDate.trim();

  // ISO YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    const valid =
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day;
    return {
      iso: valid ? trimmed : null,
      timestamp: valid ? dt.getTime() : null,
      format: "ISO",
      isValid: valid,
    };
  }

  // DD/MM/YYYY (seen in S1081: "29/10/2019")
  const dmyMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const month = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    const dt = new Date(Date.UTC(year, month - 1, day));
    const valid =
      dt.getUTCFullYear() === year &&
      dt.getUTCMonth() === month - 1 &&
      dt.getUTCDate() === day;
    const iso = valid
      ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
      : null;
    return {
      iso,
      timestamp: valid ? dt.getTime() : null,
      format: "DD/MM/YYYY",
      isValid: valid,
    };
  }

  return { iso: null, timestamp: null, format: "unknown", isValid: false };
}

function parseFiniteNumber(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(/,/g, "").trim());
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function isRevisedFiling(filing) {
  const note = typeof filing.note === "string" ? filing.note.toLowerCase() : "";
  const status = typeof filing.status === "string" ? filing.status.toLowerCase() : "";
  return Boolean(filing.revised) || note.includes("revised") || status.includes("revised");
}

function buildCanonicalSignature(filing) {
  return JSON.stringify({
    id: filing.id ?? null,
    form: filing.form ?? null,
    financial_year: filing.financial_year ?? null,
    unit: filing.unit ?? null,
    revenue: filing.revenue ?? null,
    profit: filing.profit ?? null,
    capital_inr: filing.capital_inr ?? null,
    raised_inr: filing.raised_inr ?? null,
    amount_inr: filing.amount_inr ?? null,
    shareholders: filing.shareholders ?? null,
    shares: filing.shares ?? null,
    name: filing.name ?? null,
    lender: filing.lender ?? null,
    note: filing.note ?? null,
  });
}

export function normalizeFilingsPayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return {
      ok: false,
      error: "Invalid JSON root: expected an object containing company and filings.",
      companyName: null,
      note: null,
      rawFilings: [],
      filings: [],
      activeAccountsByYear: {},
      duplicates: [],
      revisionsByYear: {},
    };
  }

  if (!Array.isArray(payload.filings)) {
    return {
      ok: false,
      error: "Invalid filings structure: expected 'filings' to be an array.",
      companyName: typeof payload.company === "string" ? payload.company : null,
      note: typeof payload.note === "string" ? payload.note : null,
      rawFilings: [],
      filings: [],
      activeAccountsByYear: {},
      duplicates: [],
      revisionsByYear: {},
    };
  }

  const seenSignatures = new Map();
  const duplicates = [];
  const normalizedFilings = [];

  payload.filings.forEach((raw, index) => {
    const safeRaw = raw && typeof raw === "object" ? raw : {};
    const dateInfo = parseFilingDate(safeRaw.filed);
    const canonicalUnit = normalizeUnitName(safeRaw.unit);
    const multiplier = canonicalUnit ? UNIT_TO_INR[canonicalUnit] : null;

    const rawRevenue = parseFiniteNumber(safeRaw.revenue);
    const rawProfit = parseFiniteNumber(safeRaw.profit);

    const hasRevenueField = Object.prototype.hasOwnProperty.call(safeRaw, "revenue");
    const hasProfitField = Object.prototype.hasOwnProperty.call(safeRaw, "profit");

    const revenueInr =
      hasRevenueField && rawRevenue !== null && multiplier !== null
        ? rawRevenue * multiplier
        : null;
    const profitInr =
      hasProfitField && rawProfit !== null && multiplier !== null
        ? rawProfit * multiplier
        : null;

    const signature = buildCanonicalSignature(safeRaw);
    const firstSeenIndex = seenSignatures.get(signature);
    const isDuplicate = firstSeenIndex !== undefined;

    const record = {
      index,
      id: safeRaw.id ?? `ROW-${index + 1}`,
      form: typeof safeRaw.form === "string" ? safeRaw.form : "Unknown",
      financialYear:
        typeof safeRaw.financial_year === "string" && safeRaw.financial_year.trim() !== ""
          ? safeRaw.financial_year.trim()
          : null,
      filedRaw: safeRaw.filed ?? null,
      filedIso: dateInfo.iso,
      filedTimestamp: dateInfo.timestamp,
      dateFormat: dateInfo.format,
      isDateValid: dateInfo.isValid,
      unitRaw: safeRaw.unit ?? null,
      unitNormalized: canonicalUnit,
      unitMultiplier: multiplier,
      isUnitSupported: safeRaw.unit === undefined || multiplier !== null,
      rawRevenue,
      rawProfit,
      revenueInr,
      profitInr,
      isRevised: isRevisedFiling(safeRaw),
      note: typeof safeRaw.note === "string" ? safeRaw.note : null,
      isDuplicate,
      duplicateOfIndex: isDuplicate ? firstSeenIndex : null,
      isActiveAccount: false,
      supersededById: null,
      raw,
    };

    if (!isDuplicate) {
      seenSignatures.set(signature, index);
    } else {
      duplicates.push({
        duplicateIndex: index,
        originalIndex: firstSeenIndex,
        id: record.id,
        financialYear: record.financialYear,
      });
    }

    normalizedFilings.push(record);
  });

  // Group non-duplicate Accounts filings by FY to resolve revisions
  const accountsByYear = new Map();
  for (const filing of normalizedFilings) {
    if (filing.isDuplicate) continue;
    if (filing.form.toLowerCase() !== "accounts" || !filing.financialYear) continue;
    const list = accountsByYear.get(filing.financialYear) || [];
    list.push(filing);
    accountsByYear.set(filing.financialYear, list);
  }

  const activeAccountsByYear = {};
  const revisionsByYear = {};

  for (const [fy, group] of accountsByYear.entries()) {
    const sorted = [...group].sort((a, b) => {
      if (a.isRevised !== b.isRevised) return a.isRevised ? -1 : 1;
      const ta = a.filedTimestamp ?? -Infinity;
      const tb = b.filedTimestamp ?? -Infinity;
      if (ta !== tb) return tb - ta;
      return b.index - a.index;
    });

    const winner = sorted[0];
    winner.isActiveAccount = true;
    activeAccountsByYear[fy] = winner;

    if (group.length > 1) {
      revisionsByYear[fy] = {
        selectedId: winner.id,
        candidates: group.map((g) => g.id),
      };
      for (const item of group) {
        if (item.index !== winner.index) {
          item.supersededById = winner.id;
        }
      }
    }
  }

  return {
    ok: true,
    error: null,
    companyName: typeof payload.company === "string" ? payload.company : "Unnamed Company",
    note: typeof payload.note === "string" ? payload.note : null,
    rawFilings: payload.filings,
    filings: normalizedFilings,
    activeAccountsByYear,
    duplicates,
    revisionsByYear,
  };
}