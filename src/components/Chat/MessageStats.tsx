import { memo } from "react";
import { MessageStats as MessageStatsType } from "../../types";

interface MessageStatsProps {
  stats: MessageStatsType;
  searchCostUsd?: number; // Search API cost (separate from LLM cost)
}

export const MessageStats = memo(function MessageStats({ stats, searchCostUsd }: MessageStatsProps) {
  const formatCost = (cost: number) => {
    if (cost < 0.01) {
      // Less than 1 cent - display in cents
      const cents = cost * 100;
      return `${cents.toFixed(4)}¢`;
    }
    return `$${cost.toFixed(2)}`;
  };

  // Calculate total cost and format display
  const totalCost = stats.cost_usd + (searchCostUsd ?? 0);
  const costDisplay = searchCostUsd && searchCostUsd > 0
    ? `${formatCost(totalCost)} (${formatCost(searchCostUsd)} search)`
    : formatCost(stats.cost_usd);

  const formatTime = (ms: number) => {
    if (ms >= 1000) {
      return `${(ms / 1000).toFixed(2)}s`;
    }
    return `${ms.toFixed(0)}ms`;
  };

  return (
    <div className="mt-2 px-3 sm:px-4 py-3 bg-bg-tertiary border border-border flex flex-wrap gap-3 sm:gap-4 lg:gap-6 text-[length:var(--text-xs)]">
      <div className="flex flex-col gap-0.5">
        <span className="text-text-muted uppercase tracking-widest">TPS</span>
        <span className="text-accent-amber font-medium glow-amber">
          {stats.tps.toFixed(1)}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-text-muted uppercase tracking-widest">Input</span>
        <span className="text-accent-cyan font-medium glow-cyan">
          {stats.input_tokens.toLocaleString()}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-text-muted uppercase tracking-widest">Output</span>
        <span className="text-accent-cyan font-medium glow-cyan">
          {stats.output_tokens.toLocaleString()}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-text-muted uppercase tracking-widest">Time</span>
        <span className="text-accent-cyan font-medium glow-cyan">
          {formatTime(stats.generation_time_ms)}
        </span>
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="text-text-muted uppercase tracking-widest">Cost</span>
        <span className="text-accent-cyan font-medium glow-cyan">
          {costDisplay}
        </span>
      </div>
    </div>
  );
});
