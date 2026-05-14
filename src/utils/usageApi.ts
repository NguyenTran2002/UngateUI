export type Granularity = "hourly" | "daily" | "weekly" | "monthly";

export interface UsageBucketByModel {
  cost_usd: number;
  search_cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  message_count: number;
  avg_tps: number;
}

export interface UsageBucket {
  period: string;
  cost_usd: number;
  search_cost_usd: number;
  input_tokens: number;
  output_tokens: number;
  message_count: number;
  avg_tps: number;
  by_model: Record<string, UsageBucketByModel>;
}

export interface UsageResponse {
  granularity: string;
  start: string;
  end: string;
  buckets: UsageBucket[];
  models_in_range: string[];
}

export interface UsageSummary {
  total_cost_usd: number;
  total_search_cost_usd: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_messages: number;
  first_record: string | null;
  last_record: string | null;
}

export async function fetchUsage(
  granularity: Granularity,
  start: string,
  end: string,
  modelId?: string,
): Promise<UsageResponse> {
  const params = new URLSearchParams({ granularity, start, end });
  if (modelId) params.set("model_id", modelId);
  const res = await fetch(`/api/usage?${params}`);
  if (!res.ok) throw new Error(`Usage API error: ${res.status}`);
  return res.json();
}

export async function fetchUsageSummary(): Promise<UsageSummary> {
  const res = await fetch("/api/usage/summary");
  if (!res.ok) throw new Error(`Usage summary API error: ${res.status}`);
  return res.json();
}
