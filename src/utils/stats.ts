import { Conversation, Message } from "../types";

// Default assumption for tokens per exchange (used as prior for smoothing)
const DEFAULT_TOKENS_PER_EXCHANGE = 400;

// Number of exchanges before the prior is fully diluted
const PRIOR_WEIGHT = 3;

/**
 * Get the current context size from conversation stats.
 *
 * @param conversation - The conversation object
 * @returns Current context size in tokens, or 0 if not tracked yet
 */
export function getCurrentContextSize(conversation: Conversation): number {
  return conversation.stats?.context_tokens ?? 0;
}

/**
 * Calculate the percentage of context window used.
 *
 * @param conversation - The conversation object
 * @param contextWindow - The model's context window size in tokens
 * @returns Percentage of context used (0-100)
 */
export function calculateContextUsedPercent(
  conversation: Conversation,
  contextWindow: number
): number {
  if (contextWindow <= 0) return 0;
  const contextSize = getCurrentContextSize(conversation);
  return (contextSize / contextWindow) * 100;
}

/**
 * Estimate how many more message exchanges can fit in the context window.
 *
 * Uses marginal tokens (actual new tokens per exchange) rather than cumulative,
 * with a prior for smoothing early estimates.
 *
 * @param messages - Array of conversation messages
 * @param contextTokens - Current context tokens from conversation.stats
 * @param contextWindow - The model's context window size in tokens
 * @returns Estimated number of remaining message exchanges
 */
export function estimateMessagesRemaining(
  messages: Message[],
  contextTokens: number,
  contextWindow: number
): number {
  // Get assistant messages with stats that have the new fields
  const assistantMessages = messages.filter(
    (m) => m.role === "assistant" && m.stats
  );

  if (assistantMessages.length === 0) {
    // No exchanges yet, use conservative default
    return Math.floor(contextWindow / DEFAULT_TOKENS_PER_EXCHANGE);
  }

  // Calculate marginal tokens for each exchange using new stats fields
  const marginalTokens: number[] = [];

  for (const msg of assistantMessages) {
    const stats = msg.stats!;
    // Use the new fields if available, fallback to estimation
    const userTokens = stats.user_message_tokens ?? 0;
    const assistantTokens = stats.assistant_tokens ?? stats.output_tokens;
    marginalTokens.push(userTokens + assistantTokens);
  }

  // Filter out zero values (from legacy messages without new fields)
  const validMarginals = marginalTokens.filter((t) => t > 0);

  if (validMarginals.length === 0) {
    // All legacy messages, use default estimation
    return Math.floor((contextWindow - contextTokens) / DEFAULT_TOKENS_PER_EXCHANGE);
  }

  // Calculate average with prior smoothing
  const priorTotal = DEFAULT_TOKENS_PER_EXCHANGE * PRIOR_WEIGHT;
  const actualTotal = validMarginals.reduce((sum, t) => sum + t, 0);
  const totalWeight = PRIOR_WEIGHT + validMarginals.length;

  const avgTokensPerExchange = (priorTotal + actualTotal) / totalWeight;

  const remainingTokens = contextWindow - contextTokens;

  if (remainingTokens <= 0 || avgTokensPerExchange <= 0) {
    return 0;
  }

  return Math.floor(remainingTokens / avgTokensPerExchange);
}
