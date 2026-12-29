import { useCallback, useMemo, useState } from "react";
import sampleFilings from "./data/filings.json";
import BusinessInsights from "./components/BusinessInsights";
import CompanyOverview from "./components/CompanyOverview";
import DataQuality from "./components/DataQuality";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import ErrorState from "./components/ErrorState";
import FilingHistory from "./components/FilingHistory";
import Header from "./components/Header";
import LoadingState from "./components/LoadingState";
import MetricCard from "./components/MetricCard";
import ProfitChart from "./components/ProfitChart";
import RevenueChart from "./components/RevenueChart";
import { calculateMetrics } from "./utils/calculateMetrics";
import { detectIssues } from "./utils/detectIssues";
import { formatInrAmount, formatPercent } from "./utils/formatCurrency";
import { generateInsights } from "./utils/generateInsights";
import { normalizeFilingsPayload } from "./utils/normalizeData";

const MAX_JSON_BYTES = 5 * 1024 * 1024; // 5 MB client-side guard

export default function App() {
  const [payload, setPayload] = useState(sampleFilings);
  const [isCustomDataset, setIsCustomDataset] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const handleUploadJson = useCallback((file) => {
    if (!file) return;

    if (file.size > MAX_JSON_BYTES) {
      setUploadError({
        title: "JSON file is too large",
        message: `Please select a JSON file smaller than 5 MB (${(file.size / (1024 * 1024)).toFixed(2)} MB selected).`,
        details: null,
      });
      return;
    }

    setIsLoading(true);
    setUploadError(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? ""));
        const check = normalizeFilingsPayload(parsed);
        if (!check.ok) {
          setUploadError({
            title: "Unsupported filings JSON structure",
            message: check.error || "Expected an object with a company name and filings array.",
            details: null,
          });
        } else {
          setPayload(parsed);
          setIsCustomDataset(true);
        }
      } catch (err) {
        setUploadError({
          title: "Invalid JSON syntax",
          message: "The uploaded file could not be parsed as valid JSON.",
          details: err instanceof Error ? err.message : String(err),
        });
      } finally {
        setIsLoading(false);
      }
    };

    reader.onerror = () => {
      setUploadError({
        title: "File read failed",
        message: "Unable to read the selected file from disk.",
        details: null,
      });
      setIsLoading(false);
    };

    reader.readAsText(file);
  }, []);

  const handleResetSample = useCallback(() => {
    setPayload(sampleFilings);
    setIsCustomDataset(false);
    setUploadError(null);
    setIsLoading(false);
  }, []);

  const normalized = useMemo(() => normalizeFilingsPayload(payload), [payload]);
  const issues = useMemo(() => detectIssues(normalized), [normalized]);
  const metrics = useMemo(() => calculateMetrics(normalized), [normalized]);
  const insights = useMemo(
    () => generateInsights(normalized, metrics, issues),
    [normalized, metrics, issues]
  );

  const manualReviewCount = useMemo(
    () => issues.filter((i) => i.manualReviewRequired).length,
    [issues]
  );

  const companyName = normalized?.ok
    ? normalized.companyName
    : payload?.company_name || "Company Financial Story";

  const latestProfitTone =
    metrics.latestProfitInr === null
      ? "neutral"
      : metrics.latestProfitInr < 0
        ? "negative"
        : "positive";

  const growthTone =
    metrics.latestRevenueGrowthPct === null
      ? "neutral"
      : metrics.latestRevenueGrowthPct >= 0
        ? "positive"
        : "warning";

  return (
    <ErrorBoundary onReset={handleResetSample}>
      <div className="min-h-screen bg-slate-100 text-slate-900 antialiased">
        <Header
          companyName={companyName}
          note={normalized?.ok ? normalized.note : null}
          latestYear={metrics.latestYear}
          coveredYearsCount={metrics.coveredYears.length}
          totalFilings={metrics.totalRawFilings}
          issuesCount={issues.length}
          isCustomDataset={isCustomDataset}
          onUploadJson={handleUploadJson}
          onResetSample={handleResetSample}
        />

        {isLoading ? (
          <LoadingState label="Validating and normalizing filings JSON..." />
        ) : uploadError ? (
          <ErrorState
            title={uploadError.title}
            message={uploadError.message}
            details={uploadError.details}
            onResetSample={handleResetSample}
            onUploadJson={handleUploadJson}
          />
        ) : !normalized.ok ? (
          <ErrorState
            title="Unable to normalize filings payload"
            message={normalized.error}
            onResetSample={handleResetSample}
            onUploadJson={handleResetSample}
          />
        ) : (
          <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
            <CompanyOverview
              companyName={companyName}
              metrics={metrics}
              issuesCount={issues.length}
              manualReviewCount={manualReviewCount}
            />

            <section
              aria-label="Key financial metrics"
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <MetricCard
                label={`Revenue (${metrics.latestYear ?? "Latest"})`}
                value={formatInrAmount(metrics.latestRevenueInr, { scale: "auto" })}
                subtext="Normalized active Accounts filing"
                badge={
                  metrics.latestRevenueGrowthPct !== null
                    ? formatPercent(metrics.latestRevenueGrowthPct, 1, true)
                    : null
                }
                tone={growthTone}
              />
              <MetricCard
                label={`Net Profit / Loss (${metrics.latestYear ?? "Latest"})`}
                value={formatInrAmount(metrics.latestProfitInr, {
                  scale: "auto",
                  signed: true,
                })}
                subtext="Negative values indicate net loss"
                tone={latestProfitTone}
              />
              <MetricCard
                label="Profit Margin"
                value={formatPercent(metrics.latestMarginPct, 1)}
                subtext="Profit / Revenue for latest active FY"
                tone={
                  metrics.latestMarginPct === null
                    ? "neutral"
                    : metrics.latestMarginPct < 0
                      ? "negative"
                      : "positive"
                }
              />
              <MetricCard
                label="Data Quality Flags"
                value={String(issues.length)}
                subtext={`${manualReviewCount} flagged for manual/CA review`}
                badge={metrics.missingYears.length > 0 ? "FY gap" : null}
                tone={issues.length > 0 ? "warning" : "positive"}
              />
            </section>

            <section
              id="charts"
              aria-label="Financial trends"
              className="grid scroll-mt-32 grid-cols-1 gap-6 lg:grid-cols-2"
            >
              <RevenueChart series={metrics.series} />
              <ProfitChart series={metrics.series} />
            </section>

            <BusinessInsights insights={insights} series={metrics.series} />

            <DataQuality issues={issues} />

            <FilingHistory filings={normalized.filings} />
          </main>
        )}
      </div>
    </ErrorBoundary>
  );
}