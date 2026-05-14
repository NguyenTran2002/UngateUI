import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { UsageBucket } from "../../utils/usageApi";
import {
  getModelColor,
  getModelName,
  getSearchCostColor,
} from "../../utils/usageColors";
import { formatPeriodLabel } from "./chartUtils";

interface CostChartProps {
  buckets: UsageBucket[];
  modelsInRange: string[];
  selectedModel: string | null;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: Array<{ name: string; value: number; color: string }>;
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="bg-bg-secondary border border-border p-2">
      <p
        className="text-text-primary mb-1"
        style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11 }}
      >
        {label}
      </p>
      {payload.map((entry, i) => (
        <p
          key={i}
          style={{
            color: entry.color,
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10,
          }}
        >
          {entry.name}: ${entry.value.toFixed(4)}
        </p>
      ))}
    </div>
  );
}

export function CostChart({
  buckets,
  modelsInRange,
  selectedModel,
}: CostChartProps) {
  const gridColor = useMemo(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--border")
        .trim(),
    [],
  );
  const tickColor = useMemo(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--text-muted")
        .trim(),
    [],
  );
  const searchColor = useMemo(() => getSearchCostColor(), []);

  const tickStyle = {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    fill: tickColor,
  };

  // All Models view: stacked bars per model + search
  const allModelsData = useMemo(() => {
    if (selectedModel) return [];
    return buckets.map((b) => {
      const point: Record<string, string | number> = {
        period: formatPeriodLabel(b.period),
      };
      for (const modelId of modelsInRange) {
        point[modelId] = b.by_model[modelId]?.cost_usd ?? 0;
      }
      point["search"] = b.search_cost_usd;
      return point;
    });
  }, [buckets, modelsInRange, selectedModel]);

  // Per-model view: grouped bars for LLM vs Search cost
  const perModelData = useMemo(() => {
    if (!selectedModel) return [];
    return buckets.map((b) => {
      const modelData = b.by_model[selectedModel];
      return {
        period: formatPeriodLabel(b.period),
        llm: modelData ? modelData.cost_usd - modelData.search_cost_usd : 0,
        search: modelData?.search_cost_usd ?? 0,
      };
    });
  }, [buckets, selectedModel]);

  const modelColor = useMemo(
    () => (selectedModel ? getModelColor(selectedModel) : ""),
    [selectedModel],
  );

  if (buckets.length === 0) return null;

  if (selectedModel) {
    return (
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={perModelData}>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
          <XAxis dataKey="period" tick={tickStyle} />
          <YAxis
            tick={tickStyle}
            tickFormatter={(v: number) => `$${v.toFixed(2)}`}
          />
          <Tooltip
            content={<CustomTooltip />}
            cursor={{ fill: "transparent" }}
          />
          <Legend
            wrapperStyle={{
              fontFamily: "'JetBrains Mono', monospace",
              fontSize: 10,
            }}
          />
          <Bar
            dataKey="llm"
            name={getModelName(selectedModel)}
            fill={modelColor}
          />
          <Bar dataKey="search" name="Search" fill={searchColor} />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={allModelsData}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis dataKey="period" tick={tickStyle} />
        <YAxis
          tick={tickStyle}
          tickFormatter={(v: number) => `$${v.toFixed(2)}`}
        />
        <Tooltip
          content={<CustomTooltip />}
          cursor={{ fill: "transparent" }}
        />
        <Legend
          wrapperStyle={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10,
          }}
        />
        {modelsInRange.map((modelId) => (
          <Bar
            key={modelId}
            dataKey={modelId}
            name={getModelName(modelId)}
            stackId="stack"
            fill={getModelColor(modelId)}
          />
        ))}
        <Bar dataKey="search" name="Search" stackId="stack" fill={searchColor} />
      </BarChart>
    </ResponsiveContainer>
  );
}
