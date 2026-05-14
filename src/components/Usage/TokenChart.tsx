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
import { formatPeriodLabel } from "./chartUtils";

interface TokenChartProps {
  buckets: UsageBucket[];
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

export function TokenChart({ buckets, selectedModel }: TokenChartProps) {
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
  const inputColor = useMemo(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent-cyan")
        .trim(),
    [],
  );
  const outputColor = useMemo(
    () =>
      getComputedStyle(document.documentElement)
        .getPropertyValue("--accent-amber")
        .trim(),
    [],
  );

  const tickStyle = {
    fontFamily: "'JetBrains Mono', monospace",
    fontSize: 10,
    fill: tickColor,
  };

  const data = useMemo(() => {
    return buckets.map((b) => {
      if (selectedModel) {
        const modelData = b.by_model[selectedModel];
        return {
          period: formatPeriodLabel(b.period),
          input: modelData?.input_tokens ?? 0,
          output: modelData?.output_tokens ?? 0,
        };
      }
      return {
        period: formatPeriodLabel(b.period),
        input: b.input_tokens,
        output: b.output_tokens,
      };
    });
  }, [buckets, selectedModel]);

  if (buckets.length === 0) return null;

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
        <XAxis dataKey="period" tick={tickStyle} />
        <YAxis tick={tickStyle} tickFormatter={(v: number) => v.toLocaleString()} />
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
        <Bar dataKey="input" name="Input Tokens" fill={inputColor} />
        <Bar dataKey="output" name="Output Tokens" fill={outputColor} />
      </BarChart>
    </ResponsiveContainer>
  );
}
