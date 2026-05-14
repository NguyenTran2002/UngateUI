// Message types

// Search overhead tracking (for accurate context calculation)
// These tokens are used during search but don't contribute to persistent context
export interface SearchOverhead {
  query_gen_input: number;    // Query generation prompt tokens
  query_gen_output: number;   // Query generation completion tokens
  augmentation_chars: number; // Characters added by search wrapper
}

export interface MessageStats {
  input_tokens: number;           // Display: total input (qg + synthesis for search)
  output_tokens: number;          // Display: total output (includes reasoning)
  cost_usd: number;               // Total LLM cost
  generation_time_ms: number;     // LLM time only (excludes search API)
  tps: number;                    // output_tokens / generation_time
  user_message_tokens: number;    // Exact user message tokens (for context tracking)
  assistant_tokens: number;       // Response tokens excluding reasoning (for context tracking)
  cached_input_tokens?: number;   // Prompt tokens served from provider cache (only present when reported)
  reasoning_tokens?: number;      // Reasoning tokens (only present when model used reasoning)
  search_overhead?: SearchOverhead;  // Only present when search was used
}

// Search types
export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  date?: string;
  last_updated?: string;
}

export interface SearchQuery {
  q: string;  // The query text
  recency?: string;  // "day" | "week" | "month" | "year"
  date_after?: string;  // "m/d/Y" format
  date_before?: string;  // "m/d/Y" format
}

// Per-message search mode chosen by the user via the input-area globe button.
// "off" = no search; "standard" = ≤5 queries; "super" = ≤50 queries.
export type SearchMode = 'off' | 'standard' | 'super';

// Raw search data from API (may have old string[] or new SearchQuery[] format)
export interface SearchDataRaw {
  enabled: boolean;
  mode?: 'standard' | 'super';  // Absent on legacy messages — defaults to "standard"
  queries: (string | SearchQuery)[];  // Old format: string[], new format: SearchQuery[]
  results: SearchResult[];
  cost_usd: number;
  source_start_index?: number;  // Global source numbering offset (1-based)
  // Sparse global source numbers parallel to `results`. Set on rehydration
  // messages from compaction when only a subset of sources is carried forward.
  result_numbers?: number[] | null;
}

export interface SearchData {
  enabled: boolean;
  mode: 'standard' | 'super';
  queries: SearchQuery[];
  results: SearchResult[];
  cost_usd: number;
  source_start_index: number;  // Global source numbering offset (1-based)
  // Sparse global numbers parallel to `results` (rehydration messages only).
  result_numbers?: number[];
}

// Normalize search query from old (string) or new (object) format
export function normalizeSearchQuery(query: string | SearchQuery): SearchQuery {
  if (typeof query === "string") {
    return { q: query };
  }
  return query;
}

// Normalize search data to ensure queries are in new format
export function normalizeSearchData(data: SearchDataRaw): SearchData {
  return {
    ...data,
    mode: data.mode ?? 'standard',
    queries: data.queries.map(normalizeSearchQuery),
    source_start_index: data.source_start_index ?? 1,
    result_numbers: data.result_numbers ?? undefined,
  };
}

// Media upload error state (for error modal)
export interface MediaErrorState {
  title: string;
  errors: { fileName?: string; message: string; suggestion: string }[];
}

export interface ImageAttachment {
  data?: string;        // base64 encoded (present locally before upload, absent in API responses)
  file_id?: string;     // GridFS ID (present in API responses)
  media_type: string;   // "image/jpeg", "video/mp4", etc.
  width: number;
  height: number;
  url?: string;         // /api/images/{file_id} (from API responses)
  type?: "image" | "video" | "file";   // defaults to "image"
  duration?: number;          // video duration in seconds
  thumbnail?: string;         // base64 JPEG thumbnail for video preview
  filename?: string;          // original filename for file attachments
  file_size?: number;         // file size in bytes
  text_preview?: string;      // first ~5000 chars for text-previewable files
}

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  reasoning_content?: string;
  search?: SearchData;  // Only on user messages with search enabled
  images?: ImageAttachment[];  // Image attachments on user messages
  stats?: MessageStats;
  bookmarked?: boolean;
  created_at?: string | null;  // ISO 8601 UTC; null/absent for pre-feature messages
  is_rehydration?: boolean;  // True if this assistant message was produced by compaction
}

// Model types
export interface ModelInfo {
  id: string;
  provider: string;
  display_name: string;
  short_name: string;
  provider_display: string;
  context_window: number;
  input_price_per_m: number;
  output_price_per_m: number;
  badges: string[];
  unsupported_params: string[];  // Params this model doesn't support (e.g., ["min_p"] for Venice)
  supports_reasoning: boolean;   // Whether this model supports reasoning/thinking output
  supports_reasoning_effort: boolean;  // Whether this model supports reasoning_effort toggle
  supports_reasoning_toggle: boolean;  // Whether this model exposes a hard on/off thinking switch (K2.6)
  supports_vision: boolean;      // Whether this model accepts image inputs
  supports_video: boolean;       // Whether this model accepts video inputs
  supports_file_upload: boolean; // Whether this model accepts general file uploads
  uses_responses_api: boolean;   // Whether this model uses OpenAI Responses API (affects reasoning levels, param availability)
}

export interface ModelsResponse {
  models: ModelInfo[];
  default_model_id: string;
}

// Conversation types
export interface ConversationSettings {
  model_id: string;
  system_prompt: string;
  include_current_date: boolean;  // Inject current date at beginning of system prompt
  temperature: number;
  top_p: number;
  top_k: number;
  min_p: number;
  max_tokens: number | null;
  presence_penalty: number;
  frequency_penalty: number;
  repetition_penalty: number;
  stop: string[];
  reasoning_effort: "none" | "low" | "medium" | "high" | "xhigh" | null;
  reasoning_enabled: boolean | null;
}

export interface CompactAndForkRequest {
  head_message_count?: number;
  tail_message_count: number;
  compaction_instructions?: string;
  nudge_reasoning?: boolean;
}

export interface CompactionStats {
  original_message_count: number;
  compacted_message_count: number;
  preserved_message_count: number;
  head_message_count?: number;
  compaction_cost_usd: number;
  compaction_input_tokens: number;
  compaction_output_tokens: number;
  compaction_reasoning_tokens?: number;
}

export interface ConversationStats {
  total_cost_usd: number;
  context_tokens: number;         // Cumulative stored context (excludes reasoning, search overhead)
}

export interface ConversationSummary {
  id: string;
  title: string;
  model: string;
  folder_id: string | null;
  preset_id: string | null;
  is_hidden: boolean;
  is_starred: boolean;
  updated_at: string;
  message_count: number;
  stats: ConversationStats;
  conversation_origin?: string;
  built_message_count?: number;
  source_conversation_id?: string;
  compaction_stats?: CompactionStats;
}

export interface Conversation {
  id: string;
  title: string;
  model: string;
  folder_id: string | null;
  preset_id: string | null;
  is_hidden: boolean;
  is_starred: boolean;
  updated_at: string;
  messages: Message[];
  settings: ConversationSettings;
  stats: ConversationStats;
  conversation_origin?: string;  // "built" for builder-created
  built_message_count?: number;
  source_conversation_id?: string;
  compaction_stats?: CompactionStats;
}

// Folder types
export interface Folder {
  id: string;
  name: string;
  is_hidden: boolean;
  is_starred: boolean;
  created_at: string;
  updated_at: string;
}

// API request/response types
export interface CreateConversationRequest {
  title?: string;
  folder_id?: string | null;
  preset_id?: string | null;
  settings?: Partial<ConversationSettings>;
}

export interface BuildConversationMessage {
  role: "user" | "assistant";
  content: string;
  images?: ImageAttachment[];
}

export interface BuildConversationRequest {
  title?: string;
  folder_id?: string | null;
  preset_id?: string | null;
  settings?: Partial<ConversationSettings>;
  messages: BuildConversationMessage[];
}

export interface UpdateConversationRequest {
  title?: string;
  folder_id?: string | null;
  preset_id?: string | null;
  is_hidden?: boolean;
  is_starred?: boolean;
  settings?: Partial<ConversationSettings>;
}

export interface ChatRequest {
  conversation_id: string;
  message: string;
  settings?: Partial<ConversationSettings>;
}

export interface CreateFolderRequest {
  name: string;
}

export interface UpdateFolderRequest {
  name?: string;
  is_hidden?: boolean;
  is_starred?: boolean;
}

// SSE event types
export interface TokenEvent {
  content: string;
}

export interface ReasoningEvent {
  content: string;
}

export interface SearchingEvent {
  status: 'generating_queries' | 'fetching_results';
  query_count?: number;
}

export interface SearchCompleteEvent {
  queries: SearchQuery[];
  results: SearchResult[];
  cost_usd: number;
  source_start_index: number;  // Global source numbering offset (1-based)
  mode?: 'standard' | 'super';
}

export interface DoneEvent {
  stats: MessageStats;
  conversation_stats: ConversationStats;
  user_created_at?: string | null;  // ISO 8601 UTC; null/absent on regenerate of pre-feature messages
  assistant_created_at?: string;    // ISO 8601 UTC
  search_cost_usd?: number;  // Perplexity API cost (separate from LLM cost)
  search?: {
    queries: SearchQuery[];
    results: SearchResult[];
    source_start_index: number;
    mode?: 'standard' | 'super';
  };
}

export interface ErrorEvent {
  message: string;
  code: string;
}

// UI state types
export interface UIState {
  settingsDrawerOpen: boolean;
  deleteModalOpen: boolean;
  deleteTarget: {
    type: "conversation" | "folder" | "message_pair";
    id: string;
    name?: string;
  } | null;
  isStreaming: boolean;
  error: ErrorEvent | null;
}

// Default model ID (matches backend default)
export const DEFAULT_MODEL_ID = "google/gemma-3-27b-it";

// Default settings (matches backend defaults)
export const DEFAULT_SETTINGS: ConversationSettings = {
  model_id: DEFAULT_MODEL_ID,
  system_prompt: "You are a helpful, knowledgeable assistant. Provide clear, accurate, and concise responses. When uncertain, acknowledge it. Adjust your tone and detail level to match the user's needs.",
  include_current_date: false,
  temperature: 0.7,
  top_p: 1.0,
  top_k: 0,
  min_p: 0.05,
  max_tokens: 8192,
  presence_penalty: 0,
  frequency_penalty: 0,
  repetition_penalty: 1.0,
  stop: [],
  reasoning_effort: null,
  reasoning_enabled: null,
};

// Fallback model info (used when models haven't loaded yet)
export const FALLBACK_MODEL: ModelInfo = {
  id: DEFAULT_MODEL_ID,
  provider: "deepinfra",
  display_name: "Gemma 3 27B",
  short_name: "Gemma",
  provider_display: "Deep Infra",
  context_window: 131072,
  input_price_per_m: 0.09,
  output_price_per_m: 0.16,
  badges: ["ZDR"],
  unsupported_params: [],
  supports_reasoning: false,
  supports_reasoning_effort: false,
  supports_reasoning_toggle: false,
  supports_vision: true,
  supports_video: false,
  supports_file_upload: false,
  uses_responses_api: false,
};

// Preset types
export interface SettingsPreset {
  id: string;
  name: string;
  model_id: string;  // Model this preset belongs to
  is_default: boolean;
  settings: ConversationSettings;
  system_prompt_tokens: number | null;  // Cached token count for system prompt
  created_at: string;
  updated_at: string;
}

export interface CreatePresetRequest {
  name: string;
  model_id: string;  // Required: model this preset belongs to
  settings: ConversationSettings;
}

export interface UpdatePresetRequest {
  name?: string;
  settings?: ConversationSettings;
}

// Copy preset between models
export interface CopyPresetRequest {
  source_preset_id: string;
  target_model_id: string;
  name?: string;  // Optional, defaults to source preset name
}

export interface CopyPresetResponse extends SettingsPreset {
  params_dropped: string[];  // Params removed (unsupported by target model)
  params_added: string[];    // Params added from target model's defaults
}
