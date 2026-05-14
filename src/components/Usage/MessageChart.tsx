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
} from "../../utils/usageColors";
import { formatPeriodLabel } from "./chartUtils";

interface MessageChartProps {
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
          {entry.name}: {entry.value.toLocaleString()}
        </p>
      ))}
    </div>
  );
}

export function MessageChart({
  buckets,
  modelsInRange,
  selectedModel,
}: MessageChartProps) {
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

  const tickStyle = {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    fill: tickColor,
  };

  // All Models view: stacked bars per model
  const allModelsData = useMemo(() => {
    if (selectedModel) return [];
    return buckets.map((b) => {
      const point: Record<string, string | number> = {
        period: formatPeriodLabel(b.period),
      };
      for (const modelId of modelsInRange) {
        point[modelId] = b.by_model[modelId]?.message_count ?? 0;
      }
      return point;
    });
  }, [buckets, modelsInRange, selectedModel]);

  // Per-model view: simple single bar
  const perModelData = useMemo(() => {
    if (!selectedModel) return [];
    return buckets.map((b) => ({
      period: formatPeriodLabel(b.period),
      messages: b.by_model[selectedModel]?.message_count ?? 0,
    }));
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
          <YAxis tick={tickStyle} />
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
            dataKey="messages"
            name={getModelName(selectedModel)}
            fill={modelColor}
          />
        </BarChart>
      </ResponsiveContainer>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={allModelsData}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis dataKey="period" tick={tickStyle} />
        <YAxis tick={tickStyle} />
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
      </BarChart>
    </ResponsiveContainer>
  );
}
