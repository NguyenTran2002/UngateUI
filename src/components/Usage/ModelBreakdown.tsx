import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { UsageBucket } from "../../utils/usageApi";
import { getModelColor, getModelName } from "../../utils/usageColors";

interface ModelBreakdownProps {
  buckets: UsageBucket[];
  modelsInRange: string[];
}

function CustomTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: Array<{
    name: string;
    value: number;
    payload: { percent: number; fill: string };
  }>;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const pct = (entry.payload.percent * 100).toFixed(1);
  return (
    <div className="bg-bg-secondary border border-border p-2">
      <p
        style={{
          color: entry.payload.fill,
          fontFamily: "'JetBrains Mono', monospace",
          fontSize: 11,
        }}
      >
        {entry.name}
      </p>
      <p
        className="text-text-primary"
        style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 10 }}
      >
        ${entry.value.toFixed(4)} ({pct}%)
      </p>
    </div>
  );
}

export function ModelBreakdown({
  buckets,
  modelsInRange,
}: ModelBreakdownProps) {
  const data = useMemo(() => {
    const costByModel: Record<string, number> = {};
    for (const modelId of modelsInRange) {
      costByModel[modelId] = 0;
    }
    for (const b of buckets) {
      for (const modelId of modelsInRange) {
        costByModel[modelId] += b.by_model[modelId]?.cost_usd ?? 0;
      }
    }
    return modelsInRange
      .map((modelId) => ({
        name: getModelName(modelId),
        modelId,
        value: costByModel[modelId],
      }))
      .filter((d) => d.value > 0);
  }, [buckets, modelsInRange]);

  if (data.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Pie
          data={data}
          dataKey="value"
          nameKey="name"
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={100}
          paddingAngle={2}
        >
          {data.map((entry) => (
            <Cell
              key={entry.modelId}
              fill={getModelColor(entry.modelId)}
            />
          ))}
        </Pie>
        <Tooltip content={<CustomTooltip />} />
        <Legend
          wrapperStyle={{
            fontFamily: "'JetBrains Mono', monospace",
            fontSize: 10,
          }}
        />
      </PieChart>
    </ResponsiveContainer>
  );
}
