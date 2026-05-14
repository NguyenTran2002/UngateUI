import { useState, useEffect, useCallback } from "react";
import {
  Granularity,
  UsageResponse,
  UsageSummary,
  fetchUsage,
  fetchUsageSummary,
} from "../utils/usageApi";
import { TimeControls } from "../components/Usage/TimeControls";
import { SummaryCards } from "../components/Usage/SummaryCards";
import { CostChart } from "../components/Usage/CostChart";
import { TokenChart } from "../components/Usage/TokenChart";
import { MessageChart } from "../components/Usage/MessageChart";
import { TpsChart } from "../components/Usage/TpsChart";
import { ModelBreakdown } from "../components/Usage/ModelBreakdown";
import { DemoBanner } from "../components/DemoBanner";
import { IS_DEMO_MODE } from "../utils/demoBackend";

function formatDisclaimer(dateStr: string): string {
  const d = new Date(dateStr + "T00:00:00");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function getDefaultStartDate(): string {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d.toISOString().split("T")[0];
}

function getDefaultEndDate(): string {
  return new Date().toISOString().split("T")[0];
}

export function UsagePage() {
  // Override overflow: hidden from globals.css (main app needs it, usage page scrolls)
  useEffect(() => {
    document.body.style.overflow = "auto";
    document.getElementById("root")!.style.overflow = "auto";
    return () => {
      document.body.style.overflow = "";
      document.getElementById("root")!.style.overflow = "";
    };
  }, []);

  const [granularity, setGranularity] = useState<Granularity>("daily");
  const [startDate, setStartDate] = useState(getDefaultStartDate);
  const [endDate, setEndDate] = useState(getDefaultEndDate);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [usageData, setUsageData] = useState<UsageResponse | null>(null);
  const [dataBounds, setDataBounds] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch data bounds once on mount (for availability disclaimer)
  useEffect(() => {
    fetchUsageSummary()
      .then(setDataBounds)
      .catch(() => {});
  }, []);

  // Fetch usage data when controls change
  const loadUsageData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const startIso = `${startDate}T00:00:00Z`;
      const endIso = `${endDate}T23:59:59Z`;
      const data = await fetchUsage(
        granularity,
        startIso,
        endIso,
        selectedModel || undefined,
      );
      setUsageData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch usage data");
    } finally {
      setLoading(false);
    }
  }, [granularity, startDate, endDate, selectedModel]);

  useEffect(() => {
    loadUsageData();
  }, [loadUsageData]);

  const isEmpty = !usageData || usageData.buckets.length === 0;

  // Build data availability disclaimer
  let disclaimer: string | null = null;
  if (dataBounds?.first_record && dataBounds?.last_record && !loading) {
    const dataStart = dataBounds.first_record.split("T")[0];
    const dataEnd = dataBounds.last_record.split("T")[0];
    const beforeData = startDate < dataStart;
    const afterData = endDate > dataEnd;
    if (beforeData && afterData) {
      disclaimer = `Usage tracking data is only available from ${formatDisclaimer(dataStart)} to ${formatDisclaimer(dataEnd)}. Dates outside this range have no recorded data.`;
    } else if (beforeData) {
      disclaimer = `Usage tracking data starts on ${formatDisclaimer(dataStart)}. Dates before this have no recorded data.`;
    } else if (afterData) {
      disclaimer = `Usage tracking data ends on ${formatDisclaimer(dataEnd)}. Dates after this have no recorded data.`;
    }
  }

  return (
    <div className="min-h-screen bg-bg-primary text-text-primary overflow-auto">
      {IS_DEMO_MODE && <DemoBanner />}
      {/* Header */}
      <div className="border-b border-border px-6 py-4 flex items-center justify-between">
        <div className="text-sm font-semibold tracking-widest text-accent-cyan flex items-center gap-2">
          <span className="animate-blink">&gt;</span>
          <span>UNGATE_ USAGE</span>
        </div>
      </div>

      {/* Time Controls */}
      <TimeControls
        granularity={granularity}
        onGranularityChange={setGranularity}
        startDate={startDate}
        endDate={endDate}
        onStartDateChange={setStartDate}
        onEndDateChange={setEndDate}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        availableModels={usageData?.models_in_range || []}
      />

      {/* Summary Cards */}
      <div className="px-6 py-6">
        <SummaryCards buckets={usageData?.buckets ?? null} loading={loading} />
      </div>

      {/* Data availability disclaimer */}
      {disclaimer && (
        <div className="mx-6 mb-6 px-4 py-3 border border-accent-amber bg-accent-amber-dim text-text-secondary text-xs">
          {disclaimer}
        </div>
      )}

      {/* Chart section / empty state */}
      <div className="px-6 pb-8 space-y-8">
        {error && (
          <div className="text-status-error text-xs">
            Error: {error}
          </div>
        )}
        {isEmpty && !loading && (
          <div className="text-text-muted text-xs py-8 text-center">
            No usage data yet. Start a conversation to begin tracking.
          </div>
        )}
        {loading && !isEmpty && (
          <div className="text-text-muted text-xs">Loading charts...</div>
        )}
        {!loading && usageData && usageData.buckets.length > 0 && (
          <>
            <div>
              <h3 className="label mb-4">COST OVER TIME</h3>
              <div className="bg-bg-secondary border border-border p-4">
                <CostChart
                  buckets={usageData.buckets}
                  modelsInRange={usageData.models_in_range}
                  selectedModel={selectedModel}
                />
              </div>
            </div>

            <div>
              <h3 className="label mb-4">TOKEN USAGE</h3>
              <div className="bg-bg-secondary border border-border p-4">
                <TokenChart
                  buckets={usageData.buckets}
                  selectedModel={selectedModel}
                />
              </div>
            </div>

            <div>
              <h3 className="label mb-4">MESSAGE COUNT</h3>
              <div className="bg-bg-secondary border border-border p-4">
                <MessageChart
                  buckets={usageData.buckets}
                  modelsInRange={usageData.models_in_range}
                  selectedModel={selectedModel}
                />
              </div>
            </div>

            <div>
              <h3 className="label mb-4">GENERATION SPEED (TPS)</h3>
              <div className="bg-bg-secondary border border-border p-4">
                <TpsChart
                  buckets={usageData.buckets}
                  modelsInRange={usageData.models_in_range}
                  selectedModel={selectedModel}
                />
              </div>
            </div>

            {selectedModel === null && (
              <div>
                <h3 className="label mb-4">MODEL BREAKDOWN</h3>
                <div className="bg-bg-secondary border border-border p-4">
                  <ModelBreakdown
                    buckets={usageData.buckets}
                    modelsInRange={usageData.models_in_range}
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
