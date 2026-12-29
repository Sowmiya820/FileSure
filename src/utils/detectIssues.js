function parseFyStartYear(fy) {
  if (typeof fy !== "string") return null;
  const match = /^(\d{4})[-/](\d{2,4})$/.exec(fy.trim());
  if (!match) return null;
  return Number(match[1]);
}

function formatFyLabel(startYear) {
  const nextTwo = String((startYear + 1) % 100).padStart(2, "0");
  return `${startYear}-${nextTwo}`;
}

export function detectIssues(normalized) {
  const issues = [];
  if (!normalized || !normalized.ok) {
    return issues;
  }

  const { filings, activeAccountsByYear, revisionsByYear } = normalized;

  // 1. Duplicate filings & inconsistent date formatting
  for (const filing of filings) {
    if (filing.isDuplicate) {
      issues.push({
        id: `dup-${filing.id}-${filing.index}`,
        type: "Duplicate filing",
        severity: "warning",
        filingId: filing.id,
        financialYear: filing.financialYear,
        explanation: `Filing ${filing.id} repeats an earlier record (row ${filing.duplicateOfIndex + 1}) with identical financial figures.`,
        actionTaken: "Excluded duplicate from totals while keeping both rows in Filing History.",
        manualReviewRequired: filing.dateFormat !== "ISO",
      });
    }

    if (!filing.isDateValid) {
      issues.push({
        id: `date-invalid-${filing.id}-${filing.index}`,
        type: "Invalid filing date",
        severity: "error",
        filingId: filing.id,
        financialYear: filing.financialYear,
        explanation: `Filing ${filing.id} has an unparseable date ("${String(filing.filedRaw ?? "")}").`,
        actionTaken: "Preserved raw date and excluded from chronological sorting.",
        manualReviewRequired: true,
      });
    } else if (filing.dateFormat !== "ISO") {
      issues.push({
        id: `date-format-${filing.id}-${filing.index}`,
        type: "Inconsistent date format",
        severity: "info",
        filingId: filing.id,
        financialYear: filing.financialYear,
        explanation: `Filing ${filing.id} uses ${filing.dateFormat} ("${filing.filedRaw}") instead of ISO YYYY-MM-DD.`,
        actionTaken: `Parsed explicitly as ${filing.filedIso} for sorting and display.`,
        manualReviewRequired: false,
      });
    }

    // 6. Unknown or unsupported units
    if (!filing.isUnitSupported) {
      issues.push({
        id: `unit-unknown-${filing.id}-${filing.index}`,
        type: "Unknown financial unit",
        severity: "error",
        filingId: filing.id,
        financialYear: filing.financialYear,
        explanation: `Filing ${filing.id} uses an unsupported unit ("${String(filing.unitRaw ?? "")}").`,
        actionTaken: "Quarantined from INR calculations; did not assume Rupees.",
        manualReviewRequired: true,
      });
    }

    // 7 & 4. Invalid / missing financial values on Accounts filings
    if (!filing.isDuplicate && filing.form.toLowerCase() === "accounts") {
      const revMissing = filing.rawRevenue === null;
      const profitMissing = filing.rawProfit === null;
      if (revMissing || profitMissing) {
        issues.push({
          id: `missing-fin-${filing.id}-${filing.index}`,
          type: "Missing financial values",
          severity: "warning",
          filingId: filing.id,
          financialYear: filing.financialYear,
          explanation: `Accounts filing ${filing.id} is missing ${[
            revMissing ? "revenue" : null,
            profitMissing ? "profit" : null,
          ]
            .filter(Boolean)
            .join(" and ")}.`,
          actionTaken: "Kept missing values as null; never coerced to zero.",
          manualReviewRequired: true,
        });
      }

      // 8. Negative revenue (losses on profit are normal and tracked in metrics/insights)
      if (filing.revenueInr !== null && filing.revenueInr < 0) {
        issues.push({
          id: `neg-rev-${filing.id}-${filing.index}`,
          type: "Negative revenue",
          severity: "error",
          filingId: filing.id,
          financialYear: filing.financialYear,
          explanation: `Accounts filing ${filing.id} reports negative revenue, which is atypical.`,
          actionTaken: "Flagged for audit review without deleting the record.",
          manualReviewRequired: true,
        });
      }
    }
  }

  // 2 & 3. Multiple filings per FY & Revised filings
  for (const [fy, info] of Object.entries(revisionsByYear)) {
    const active = activeAccountsByYear[fy];
    const hasRevisedFlag = info.candidates.some((id) =>
      filings.some((f) => !f.isDuplicate && f.id === id && f.isRevised)
    );
    issues.push({
      id: `rev-${fy}`,
      type: hasRevisedFlag ? "Revised filing" : "Multiple filings for same FY",
      severity: "warning",
      filingId: info.candidates.join(", "),
      financialYear: fy,
      explanation: `FY ${fy} has multiple Accounts filings (${info.candidates.join(", ")}). Selected ${info.selectedId} as active.`,
      actionTaken: "Used the revised/latest filing for metrics and retained superseded filings in history.",
      manualReviewRequired: true,
    });
    if (!active) {
      issues.push({
        id: `rev-missing-active-${fy}`,
        type: "Revision resolution error",
        severity: "error",
        filingId: info.candidates.join(", "),
        financialYear: fy,
        explanation: `Could not resolve an active Accounts filing for FY ${fy}.`,
        actionTaken: "Excluded FY from active totals.",
        manualReviewRequired: true,
      });
    }
  }

  // Mixed units across active Accounts filings
  const activeAccounts = Object.entries(activeAccountsByYear)
    .map(([fy, rec]) => ({ fy, rec }))
    .sort((a, b) => (parseFyStartYear(a.fy) ?? 0) - (parseFyStartYear(b.fy) ?? 0));

  const distinctUnits = new Set(
    activeAccounts.map((x) => x.rec.unitNormalized).filter(Boolean)
  );
  if (distinctUnits.size > 1) {
    issues.push({
      id: "mixed-units",
      type: "Mixed financial units",
      severity: "info",
      filingId: activeAccounts.map((x) => x.rec.id).join(", "),
      financialYear: "Multiple",
      explanation: `Active Accounts filings mix units (${Array.from(distinctUnits).join(", ")}).`,
      actionTaken: "Converted all supported units to INR before comparison and charting.",
      manualReviewRequired: false,
    });
  }

  // 5. Missing financial years (gaps in FY sequence)
  const yearsWithStart = activeAccounts
    .map((x) => ({ fy: x.fy, start: parseFyStartYear(x.fy), rec: x.rec }))
    .filter((x) => x.start !== null);

  for (let i = 0; i < yearsWithStart.length; i += 1) {
    const curr = yearsWithStart[i];

    if (i > 0) {
      const prev = yearsWithStart[i - 1];
      if (curr.start - prev.start > 1) {
        const missingLabels = [];
        for (let y = prev.start + 1; y < curr.start; y += 1) {
          missingLabels.push(formatFyLabel(y));
        }
        issues.push({
          id: `missing-fy-${prev.fy}-${curr.fy}`,
          type: "Missing financial year",
          severity: "warning",
          filingId: `${prev.rec.id} -> ${curr.rec.id}`,
          financialYear: missingLabels.join(", "),
          explanation: `No Accounts filing found between FY ${prev.fy} and FY ${curr.fy} (missing ${missingLabels.join(", ")}).`,
          actionTaken: "Preserved gap in charts and YoY calculations; did not interpolate.",
          manualReviewRequired: true,
        });
      }

      // 9. Unusually large YoY revenue swings
      if (
        prev.rec.revenueInr !== null &&
        curr.rec.revenueInr !== null &&
        prev.rec.revenueInr > 0
      ) {
        const ratio = curr.rec.revenueInr / prev.rec.revenueInr;
        if (ratio >= 3 || ratio <= 0.25) {
          const pct = ((ratio - 1) * 100).toFixed(1);
          issues.push({
            id: `swing-${prev.fy}-${curr.fy}`,
            type: "Unusually large revenue swing",
            severity: "warning",
            filingId: `${prev.rec.id} -> ${curr.rec.id}`,
            financialYear: `${prev.fy} to ${curr.fy}`,
            explanation: `Revenue changed by ${pct}% (${ratio.toFixed(2)}x) from ${prev.rec.id} (${prev.fy}) to ${curr.rec.id} (${curr.fy}).`,
            actionTaken: "Retained reported figures and flagged for unit/entry verification.",
            manualReviewRequired: true,
          });
        }
      }
    }

    // 11. Unit-outlier check against neighboring FYs (e.g., S1239 labeled lakhs at 8.91)
    const neighbors = [
      yearsWithStart[i - 1]?.rec?.revenueInr,
      yearsWithStart[i + 1]?.rec?.revenueInr,
    ].filter((v) => typeof v === "number" && Number.isFinite(v) && v > 0);

    if (
      curr.rec.revenueInr !== null &&
      curr.rec.revenueInr > 0 &&
      neighbors.length > 0
    ) {
      const benchmark =
        neighbors.length === 2
          ? (neighbors[0] + neighbors[1]) / 2
          : neighbors[0];

      if (curr.rec.revenueInr < benchmark * 0.2) {
        issues.push({
          id: `unit-outlier-${curr.rec.id}-${curr.fy}`,
          type: "Possible unit mismatch",
          severity: "warning",
          filingId: curr.rec.id,
          financialYear: curr.fy,
          explanation: `Filing ${curr.rec.id} (₹${curr.rec.revenueInr.toLocaleString("en-IN")}) is under 20% of neighboring FY revenue benchmark (₹${Math.round(benchmark).toLocaleString("en-IN")}). Verify unit label ("${String(curr.rec.unitRaw ?? "unknown")}").`,
          actionTaken: "Retained normalized value as reported; flagged for CA/manual review.",
          manualReviewRequired: true,
        });
      }
    }
  }

  // 10. Loan chronology paradox (e.g., S1190 repaid before S1102 registered)
  const loansByLender = new Map();
  for (const filing of filings) {
    if (filing.isDuplicate || !filing.isDateValid) continue;
    const formLower = filing.form.toLowerCase();
    if (!formLower.includes("loan")) continue;
    const lender = typeof filing.raw?.lender === "string" ? filing.raw.lender : "Unknown lender";
    const list = loansByLender.get(lender) || [];
    list.push(filing);
    loansByLender.set(lender, list);
  }

  for (const [lender, events] of loansByLender.entries()) {
    const registered = events.filter((e) => e.form.toLowerCase().includes("registered"));
    const repaid = events.filter((e) => e.form.toLowerCase().includes("repaid"));
    for (const rep of repaid) {
      for (const reg of registered) {
        if (rep.filedTimestamp < reg.filedTimestamp) {
          issues.push({
            id: `loan-chrono-${reg.id}-${rep.id}`,
            type: "Inconsistent filing chronology",
            severity: "error",
            filingId: `${rep.id} before ${reg.id}`,
            financialYear: "Non-FY",
            explanation: `Loan repayment (${rep.id}, ${rep.filedIso}) is dated earlier than loan registration (${reg.id}, ${reg.filedIso}) for ${lender}.`,
            actionTaken: "Kept both events in history and flagged chronology reversal for review.",
            manualReviewRequired: true,
          });
        }
      }
    }
  }

  return issues;
}