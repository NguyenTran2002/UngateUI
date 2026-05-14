import { Granularity } from "../../utils/usageApi";
import { getModelName } from "../../utils/usageColors";

const GRANULARITIES: { value: Granularity; label: string }[] = [
  { value: "hourly", label: "Hourly" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
];

interface TimeControlsProps {
  granularity: Granularity;
  onGranularityChange: (g: Granularity) => void;
  startDate: string;
  endDate: string;
  onStartDateChange: (d: string) => void;
  onEndDateChange: (d: string) => void;
  selectedModel: string | null;
  onModelChange: (modelId: string | null) => void;
  availableModels: string[];
}

export function TimeControls({
  granularity,
  onGranularityChange,
  startDate,
  endDate,
  onStartDateChange,
  onEndDateChange,
  selectedModel,
  onModelChange,
  availableModels,
}: TimeControlsProps) {
  return (
    <div className="bg-bg-secondary border-b border-border px-6 py-4 flex flex-wrap items-end gap-6">
      {/* Granularity */}
      <div>
        <div className="label mb-2">Granularity</div>
        <div className="flex">
          {GRANULARITIES.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => onGranularityChange(value)}
              className={
                value === granularity
                  ? "btn bg-accent-cyan text-bg-primary border-accent-cyan"
                  : "btn"
              }
              style={{ fontSize: 12 }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Date Range */}
      <div>
        <div className="label mb-2">Start</div>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onStartDateChange(e.target.value)}
          className="input"
          style={{ fontSize: 12 }}
        />
      </div>
      <div>
        <div className="label mb-2">End</div>
        <input
          type="date"
          value={endDate}
          onChange={(e) => onEndDateChange(e.target.value)}
          className="input"
          style={{ fontSize: 12 }}
        />
      </div>

      {/* Quick Select */}
      <div>
        <div className="label mb-2">&nbsp;</div>
        <button
          onClick={() => {
            const today = new Date().toISOString().split("T")[0];
            onStartDateChange(today);
            onEndDateChange(today);
            onGranularityChange("hourly");
          }}
          className="btn bg-accent-cyan text-bg-primary border-accent-cyan"
          style={{ fontSize: 12 }}
        >
          Today
        </button>
      </div>

      {/* Model Filter */}
      <div>
        <div className="label mb-2">Model</div>
        <select
          value={selectedModel || ""}
          onChange={(e) =>
            onModelChange(e.target.value === "" ? null : e.target.value)
          }
          className="input"
          style={{ fontSize: 12 }}
        >
          <option value="">All Models</option>
          {availableModels.map((modelId) => (
            <option key={modelId} value={modelId}>
              {getModelName(modelId)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
