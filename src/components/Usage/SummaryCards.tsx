import { UsageBucket } from "../../utils/usageApi";

interface SummaryCardsProps {
  buckets: UsageBucket[] | null;
  loading: boolean;
}

function formatNumber(n: number): string {
  return n.toLocaleString();
}

function formatCost(n: number): string {
  return `$${n.toFixed(2)}`;
}

export function SummaryCards({ buckets, loading }: SummaryCardsProps) {
  if (loading || !buckets) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => (
          <div
            key={i}
            className="bg-bg-secondary border border-border p-4 animate-pulse"
          >
            <div className="label mb-1">&nbsp;</div>
            <div className="h-6 bg-bg-tertiary w-24" />
          </div>
        ))}
      </div>
    );
  }

  // Derive totals from the current buckets (reflects filters)
  let totalCost = 0;
  let totalSearchCost = 0;
  let totalInput = 0;
  let totalOutput = 0;
  let totalMessages = 0;
  for (const b of buckets) {
    totalCost += b.cost_usd + b.search_cost_usd;
    totalSearchCost += b.search_cost_usd;
    totalInput += b.input_tokens;
    totalOutput += b.output_tokens;
    totalMessages += b.message_count;
  }

  const llmCost = totalCost - totalSearchCost;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Cost */}
      <div className="bg-bg-secondary border border-border p-4">
        <div className="label mb-1">Total Cost</div>
        <div className="text-lg font-semibold text-text-primary">
          {formatCost(totalCost)}
        </div>
        <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
          {formatCost(llmCost)} LLM + {formatCost(totalSearchCost)} search
        </div>
      </div>

      {/* Total Tokens */}
      <div className="bg-bg-secondary border border-border p-4">
        <div className="label mb-1">Total Tokens</div>
        <div className="text-lg font-semibold text-text-primary">
          {formatNumber(totalInput + totalOutput)}
        </div>
        <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
          {formatNumber(totalInput)} in / {formatNumber(totalOutput)} out
        </div>
      </div>

      {/* Total Messages */}
      <div className="bg-bg-secondary border border-border p-4">
        <div className="label mb-1">Total Messages</div>
        <div className="text-lg font-semibold text-text-primary">
          {formatNumber(totalMessages)}
        </div>
        <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
          assistant responses
        </div>
      </div>

      {/* Avg Cost / Message */}
      <div className="bg-bg-secondary border border-border p-4">
        <div className="label mb-1">Avg Cost / Message</div>
        <div className="text-lg font-semibold text-text-primary">
          {totalMessages > 0
            ? formatCost(totalCost / totalMessages)
            : "$0.00"}
        </div>
        <div className="text-[length:var(--text-xs)] text-text-muted mt-0.5">
          {totalMessages > 0
            ? `${formatNumber(Math.round((totalInput + totalOutput) / totalMessages))} tokens/msg`
            : "no data"}
        </div>
      </div>
    </div>
  );
}
