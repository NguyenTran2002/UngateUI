import {
  Conversation,
  ConversationSummary,
  ConversationSettings,
  CompactAndForkRequest,
  Folder,
  CreateConversationRequest,
  BuildConversationRequest,
  UpdateConversationRequest,
  CreateFolderRequest,
  UpdateFolderRequest,
  TokenEvent,
  ReasoningEvent,
  SearchingEvent,
  SearchCompleteEvent,
  DoneEvent,
  ErrorEvent,
  SettingsPreset,
  CreatePresetRequest,
  UpdatePresetRequest,
  CopyPresetRequest,
  CopyPresetResponse,
  ModelsResponse,
  ImageAttachment,
} from "../types";

const API_BASE = "/api";

// Models API
export async function getModels(): Promise<ModelsResponse> {
  const response = await fetch(`${API_BASE}/models`);
  if (!response.ok) {
    throw new Error(`Failed to fetch models: HTTP ${response.status}`);
  }
  return response.json();
}

// Helper for JSON requests
async function fetchJSON<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: "Request failed",
    }));
    throw new Error(error.message || `HTTP ${response.status}`);
  }

  return response.json();
}

// Conversations API
export async function getConversations(includeHidden: boolean = false): Promise<ConversationSummary[]> {
  const params = includeHidden ? "?include_hidden=true" : "";
  const data = await fetchJSON<{ conversations: ConversationSummary[] }>(
    `/conversations${params}`
  );
  return data.conversations;
}

export async function getConversation(id: string): Promise<Conversation> {
  return fetchJSON<Conversation>(`/conversations/${id}`);
}

export async function createConversation(
  request: CreateConversationRequest = {}
): Promise<Conversation> {
  return fetchJSON<Conversation>("/conversations", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function buildConversation(
  request: BuildConversationRequest
): Promise<Conversation> {
  return fetchJSON<Conversation>("/conversations/build", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function updateConversation(
  id: string,
  request: UpdateConversationRequest
): Promise<Conversation> {
  return fetchJSON<Conversation>(`/conversations/${id}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function duplicateConversation(id: string): Promise<ConversationSummary> {
  return fetchJSON<ConversationSummary>(`/conversations/${id}/duplicate`, {
    method: "POST",
  });
}

export async function compactAndFork(
  id: string,
  request: CompactAndForkRequest
): Promise<ConversationSummary> {
  return fetchJSON<ConversationSummary>(`/conversations/${id}/compact-and-fork`, {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function deleteConversation(id: string): Promise<void> {
  await fetch(`${API_BASE}/conversations/${id}`, {
    method: "DELETE",
  });
}

export async function truncateConversation(
  id: string,
  messageIndex: number
): Promise<Conversation> {
  return fetchJSON<Conversation>(`/conversations/${id}/truncate`, {
    method: "POST",
    body: JSON.stringify({ message_index: messageIndex }),
  });
}

export async function updateMessageContent(
  conversationId: string,
  messageIndex: number,
  content: string,
  images?: ImageAttachment[]
): Promise<Conversation> {
  const body: Record<string, unknown> = { content };
  if (images !== undefined) {
    body.images = images;
  }
  return fetchJSON<Conversation>(
    `/conversations/${conversationId}/messages/${messageIndex}`,
    {
      method: "PATCH",
      body: JSON.stringify(body),
    }
  );
}

export async function toggleMessageBookmark(
  conversationId: string,
  messageIndex: number,
  bookmarked: boolean
): Promise<Conversation> {
  return fetchJSON<Conversation>(
    `/conversations/${conversationId}/messages/${messageIndex}`,
    {
      method: "PATCH",
      body: JSON.stringify({ bookmarked }),
    }
  );
}

export async function deleteSingleMessage(
  conversationId: string,
  messageIndex: number
): Promise<Conversation> {
  return fetchJSON<Conversation>(
    `/conversations/${conversationId}/messages/${messageIndex}`,
    { method: "DELETE" }
  );
}

// Folders API
export async function getFolders(includeHidden: boolean = false): Promise<Folder[]> {
  const params = includeHidden ? "?include_hidden=true" : "";
  const data = await fetchJSON<{ folders: Folder[] }>(`/folders${params}`);
  return data.folders;
}

export async function createFolder(
  request: CreateFolderRequest
): Promise<Folder> {
  return fetchJSON<Folder>("/folders", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function updateFolder(
  id: string,
  request: UpdateFolderRequest
): Promise<Folder> {
  return fetchJSON<Folder>(`/folders/${id}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deleteFolder(id: string): Promise<void> {
  await fetch(`${API_BASE}/folders/${id}`, {
    method: "DELETE",
  });
}

// Settings API
export async function getDefaultSettings(): Promise<ConversationSettings> {
  return fetchJSON<ConversationSettings>("/settings/defaults");
}

export async function updateDefaultSettings(
  settings: Partial<ConversationSettings>
): Promise<ConversationSettings> {
  return fetchJSON<ConversationSettings>("/settings/defaults", {
    method: "PUT",
    body: JSON.stringify(settings),
  });
}

// Presets API
export async function getPresets(modelId: string): Promise<SettingsPreset[]> {
  const data = await fetchJSON<{ presets: SettingsPreset[] }>(
    `/presets?model_id=${encodeURIComponent(modelId)}`
  );
  return data.presets;
}

export async function getPreset(id: string): Promise<SettingsPreset> {
  return fetchJSON<SettingsPreset>(`/presets/${id}`);
}

export async function createPreset(
  request: CreatePresetRequest
): Promise<SettingsPreset> {
  return fetchJSON<SettingsPreset>("/presets", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

export async function updatePreset(
  id: string,
  request: UpdatePresetRequest
): Promise<SettingsPreset> {
  return fetchJSON<SettingsPreset>(`/presets/${id}`, {
    method: "PUT",
    body: JSON.stringify(request),
  });
}

export async function deletePreset(id: string): Promise<void> {
  await fetch(`${API_BASE}/presets/${id}`, {
    method: "DELETE",
  });
}

export async function copyPreset(
  request: CopyPresetRequest
): Promise<CopyPresetResponse> {
  return fetchJSON<CopyPresetResponse>("/presets/copy", {
    method: "POST",
    body: JSON.stringify(request),
  });
}

// Chat API (SSE streaming)
export interface ChatStreamCallbacks {
  onToken: (content: string) => void;
  onReasoning?: (content: string) => void;
  onSearching?: (data: SearchingEvent) => void;
  onSearchComplete?: (data: SearchCompleteEvent) => void;
  onDone: (data: DoneEvent) => void;
  onError: (error: ErrorEvent) => void;
}

export type RegenerateStreamCallbacks = ChatStreamCallbacks;

// Get user's local date and time (YYYY-MM-DDTHH:MM)
function getUserLocalDate(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const hours = String(d.getHours()).padStart(2, "0");
  const minutes = String(d.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

// Get user's timezone: prefer IANA name (e.g. "America/Los_Angeles"),
// fall back to numeric offset (e.g. "UTC-07:00") if unavailable.
function getUserTimezone(): string {
  try {
    const iana = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (iana) return iana;
  } catch {
    // fall through to offset
  }
  const offsetMin = new Date().getTimezoneOffset();
  const sign = offsetMin <= 0 ? "+" : "-";
  const abs = Math.abs(offsetMin);
  const hh = String(Math.floor(abs / 60)).padStart(2, "0");
  const mm = String(abs % 60).padStart(2, "0");
  return `UTC${sign}${hh}:${mm}`;
}

export async function sendChatMessage(
  conversationId: string,
  message: string,
  callbacks: ChatStreamCallbacks,
  settings?: Partial<ConversationSettings>,
  signal?: AbortSignal,
  searchEnabled?: boolean,
  images?: ImageAttachment[],
  superSearchEnabled?: boolean
): Promise<void> {
  const response = await fetch(`${API_BASE}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      message,
      settings,
      search_enabled: searchEnabled,
      super_search_enabled: superSearchEnabled,
      user_local_date: getUserLocalDate(),
      user_timezone: getUserTimezone(),
      images: images && images.length > 0 ? images : undefined,
    }),
    signal,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: "Request failed",
      code: "UNKNOWN_ERROR",
    }));
    callbacks.onError(error);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError({ message: "No response body", code: "STREAM_ERROR" });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let currentEventType = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("event: ")) {
          currentEventType = line.slice(7).trim();
        } else if (line.startsWith("data: ")) {
          const data = line.slice(6);
          try {
            const parsed = JSON.parse(data);

            switch (currentEventType) {
              case "token":
                callbacks.onToken((parsed as TokenEvent).content);
                break;
              case "reasoning":
                callbacks.onReasoning?.((parsed as ReasoningEvent).content);
                break;
              case "searching":
                callbacks.onSearching?.(parsed as SearchingEvent);
                break;
              case "search_complete":
                callbacks.onSearchComplete?.(parsed as SearchCompleteEvent);
                break;
              case "done":
                callbacks.onDone(parsed as DoneEvent);
                break;
              case "error":
                callbacks.onError(parsed as ErrorEvent);
                break;
            }
          } catch (e) {
            // Ignore JSON parse errors for incomplete data
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function regenerateResponse(
  conversationId: string,
  callbacks: RegenerateStreamCallbacks,
  settings?: Partial<ConversationSettings>,
  signal?: AbortSignal,
  searchEnabled?: boolean,
  reuseSearch?: boolean,
  superSearchEnabled?: boolean
): Promise<void> {
  const response = await fetch(`${API_BASE}/regenerate`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      settings,
      search_enabled: searchEnabled,
      super_search_enabled: superSearchEnabled,
      reuse_search: reuseSearch,
      user_local_date: getUserLocalDate(),
      user_timezone: getUserTimezone(),
    }),
    signal,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({
      message: "Request failed",
      code: "UNKNOWN_ERROR",
    }));
    callbacks.onError(error);
    return;
  }

  const reader = response.body?.getReader();
  if (!reader) {
    callbacks.onError({ message: "No response body", code: "STREAM_ERROR" });
    return;
  }

  const decoder = new TextDecoder();
  let buffer = "";
  let currentEventType = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (line.startsWith("event: ")) {
          currentEventType = line.slice(7).trim();
        } else if (line.startsWith("data: ")) {
          const data = line.slice(6);
          try {
            const parsed = JSON.parse(data);

            switch (currentEventType) {
              case "token":
                callbacks.onToken((parsed as TokenEvent).content);
                break;
              case "reasoning":
                callbacks.onReasoning?.((parsed as ReasoningEvent).content);
                break;
              case "searching":
                callbacks.onSearching?.(parsed as SearchingEvent);
                break;
              case "search_complete":
                callbacks.onSearchComplete?.(parsed as SearchCompleteEvent);
                break;
              case "done":
                callbacks.onDone(parsed as DoneEvent);
                break;
              case "error":
                callbacks.onError(parsed as ErrorEvent);
                break;
            }
          } catch (e) {
            // Ignore JSON parse errors for incomplete data
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}
