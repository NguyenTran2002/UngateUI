// Demo backend: intercepts /api/* fetches and returns canned responses so the
// UI shell can boot with no real backend connected. Enabled when the env var
// VITE_DEMO_MODE is "true" at build/dev time. Imported for side effects from
// main.tsx and usage.tsx.

import type {
  Conversation,
  ConversationSettings,
  ModelsResponse,
} from "../types";
import {
  DEMO_CONVERSATIONS,
  DEMO_MODEL,
  DEMO_PRESET,
  DEMO_SETTINGS,
  DEMO_STREAMED_REPLY,
  toSummary,
} from "./demoFixtures";
import type { UsageResponse, UsageSummary } from "./usageApi";

// Mutable in-memory store. Lives for the lifetime of the page; reload restores
// the seeded fixtures. Sufficient for a tour-style demo.
const store: Map<string, Conversation> = new Map(
  DEMO_CONVERSATIONS.map((c) => [c.id, c]),
);

const EMPTY_USAGE_SUMMARY: UsageSummary = {
  total_cost_usd: 0,
  total_search_cost_usd: 0,
  total_input_tokens: 0,
  total_output_tokens: 0,
  total_messages: 0,
  first_record: null,
  last_record: null,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function notAvailable(): Response {
  return jsonResponse(
    {
      message: "Demo mode: no backend is connected. This action is disabled.",
      code: "DEMO_MODE",
    },
    503,
  );
}

function newId(): string {
  return `demo-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function tokenize(text: string): string[] {
  // Split on whitespace while keeping the whitespace attached so concatenation
  // reproduces the original text exactly. Roughly approximates streamed tokens.
  return text.match(/\S+\s*|\s+/g) ?? [text];
}

function sseEvent(event: string, data: unknown): Uint8Array {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  return new TextEncoder().encode(payload);
}

function makeFakeChatStream(opts: {
  conversationId: string;
  userMessageContent: string | null; // null for regenerate
  delayMs?: number;
}): Response {
  const { conversationId, userMessageContent } = opts;
  const delayMs = opts.delayMs ?? 30;
  const tokens = tokenize(DEMO_STREAMED_REPLY);
  const conv = store.get(conversationId);

  const nowIso = new Date().toISOString();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      // The consumer's AbortSignal closes the reader, which surfaces here as
      // an enqueue error. The try/catch below handles that cleanly.
      let aborted = false;

      try {
        for (const tok of tokens) {
          if (aborted) break;
          controller.enqueue(sseEvent("token", { content: tok }));
          await new Promise((r) => setTimeout(r, delayMs));
        }

        const inputTokens = Math.ceil(
          (userMessageContent ?? "").length / 4 + DEMO_SETTINGS.system_prompt.length / 4,
        );
        const outputTokens = Math.ceil(DEMO_STREAMED_REPLY.length / 4);
        const generationTimeMs = tokens.length * delayMs;
        const cost =
          (inputTokens * DEMO_MODEL.input_price_per_m) / 1_000_000 +
          (outputTokens * DEMO_MODEL.output_price_per_m) / 1_000_000;

        // Persist into the in-memory store so a switch-away-and-back shows the
        // new messages in the same session. Reload still resets.
        if (conv) {
          if (userMessageContent !== null) {
            conv.messages.push({
              role: "user",
              content: userMessageContent,
              created_at: nowIso,
            });
          } else if (conv.messages.length > 0) {
            // Regenerate: drop the trailing assistant message if present.
            const last = conv.messages[conv.messages.length - 1];
            if (last.role === "assistant") {
              conv.messages.pop();
            }
          }
          conv.messages.push({
            role: "assistant",
            content: DEMO_STREAMED_REPLY,
            stats: {
              input_tokens: inputTokens,
              output_tokens: outputTokens,
              cost_usd: cost,
              generation_time_ms: generationTimeMs,
              tps: (outputTokens / generationTimeMs) * 1000,
              user_message_tokens: Math.ceil((userMessageContent ?? "").length / 4),
              assistant_tokens: outputTokens,
            },
            created_at: nowIso,
          });
          conv.updated_at = nowIso;
          conv.stats.total_cost_usd += cost;
          conv.stats.context_tokens += inputTokens + outputTokens;
        }

        controller.enqueue(
          sseEvent("done", {
            stats: {
              input_tokens: inputTokens,
              output_tokens: outputTokens,
              cost_usd: cost,
              generation_time_ms: generationTimeMs,
              tps: (outputTokens / generationTimeMs) * 1000,
              user_message_tokens: Math.ceil((userMessageContent ?? "").length / 4),
              assistant_tokens: outputTokens,
            },
            conversation_stats: conv
              ? conv.stats
              : { total_cost_usd: cost, context_tokens: inputTokens + outputTokens },
            user_created_at: userMessageContent !== null ? nowIso : null,
            assistant_created_at: nowIso,
          }),
        );
        controller.close();
      } catch {
        // Reader was released (user clicked Stop, switched away, etc.). Nothing
        // to do — the stream is already torn down.
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}

function createDemoConversation(body: {
  title?: string;
  folder_id?: string | null;
  preset_id?: string | null;
  settings?: Partial<ConversationSettings>;
}): Conversation {
  const id = newId();
  const now = new Date().toISOString();
  const conv: Conversation = {
    id,
    title: body.title ?? "New Conversation",
    model: DEMO_MODEL.id,
    folder_id: body.folder_id ?? null,
    preset_id: body.preset_id ?? DEMO_PRESET.id,
    is_hidden: false,
    is_starred: false,
    updated_at: now,
    messages: [],
    settings: { ...DEMO_SETTINGS, ...(body.settings ?? {}) },
    stats: { total_cost_usd: 0, context_tokens: 0 },
  };
  store.set(id, conv);
  return conv;
}

async function handleAsync(
  method: string,
  path: string,
  search: URLSearchParams,
  body: unknown,
): Promise<Response | null> {
  // --- Models / presets / settings ---
  if (method === "GET" && path === "/api/models") {
    const resp: ModelsResponse = {
      models: [DEMO_MODEL],
      default_model_id: DEMO_MODEL.id,
    };
    return jsonResponse(resp);
  }

  if (method === "GET" && path === "/api/folders") {
    return jsonResponse({ folders: [] });
  }

  if (method === "GET" && path === "/api/presets") {
    return jsonResponse({ presets: [DEMO_PRESET] });
  }

  if (method === "GET" && path === "/api/settings/defaults") {
    return jsonResponse(DEMO_SETTINGS);
  }

  // --- Conversations ---
  if (method === "GET" && path === "/api/conversations") {
    const conversations = Array.from(store.values())
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
      .map(toSummary);
    return jsonResponse({ conversations });
  }

  const convMatch = path.match(/^\/api\/conversations\/([^/]+)$/);
  if (convMatch && method === "GET") {
    const conv = store.get(convMatch[1]);
    if (!conv) return jsonResponse({ message: "Not found", code: "NOT_FOUND" }, 404);
    return jsonResponse(conv);
  }
  if (convMatch && method === "DELETE") {
    store.delete(convMatch[1]);
    return new Response(null, { status: 204 });
  }
  if (convMatch && method === "PUT") {
    // Best-effort: apply title / hidden / starred / settings updates so the
    // sidebar reflects rename and pin actions during the demo session.
    const conv = store.get(convMatch[1]);
    if (!conv) return jsonResponse({ message: "Not found", code: "NOT_FOUND" }, 404);
    const patch = (body ?? {}) as Partial<Conversation>;
    if (typeof patch.title === "string") conv.title = patch.title;
    if (patch.folder_id !== undefined) conv.folder_id = patch.folder_id ?? null;
    if (typeof patch.is_hidden === "boolean") conv.is_hidden = patch.is_hidden;
    if (typeof patch.is_starred === "boolean") conv.is_starred = patch.is_starred;
    if (patch.settings) conv.settings = { ...conv.settings, ...patch.settings };
    return jsonResponse(conv);
  }

  if (method === "POST" && path === "/api/conversations") {
    const conv = createDemoConversation((body as Parameters<typeof createDemoConversation>[0]) ?? {});
    return jsonResponse(conv);
  }

  // --- Chat / regenerate (streamed) ---
  if (method === "POST" && path === "/api/chat") {
    const req = (body ?? {}) as { conversation_id?: string; message?: string };
    if (!req.conversation_id) {
      return jsonResponse({ message: "conversation_id required", code: "BAD_REQUEST" }, 400);
    }
    return makeFakeChatStream({
      conversationId: req.conversation_id,
      userMessageContent: req.message ?? "",
    });
  }

  if (method === "POST" && path === "/api/regenerate") {
    const req = (body ?? {}) as { conversation_id?: string };
    if (!req.conversation_id) {
      return jsonResponse({ message: "conversation_id required", code: "BAD_REQUEST" }, 400);
    }
    return makeFakeChatStream({
      conversationId: req.conversation_id,
      userMessageContent: null,
    });
  }

  // --- Usage dashboard ---
  if (method === "GET" && path === "/api/usage/summary") {
    return jsonResponse(EMPTY_USAGE_SUMMARY);
  }

  if (method === "GET" && path === "/api/usage") {
    const resp: UsageResponse = {
      granularity: search.get("granularity") ?? "daily",
      start: search.get("start") ?? new Date().toISOString(),
      end: search.get("end") ?? new Date().toISOString(),
      buckets: [],
      models_in_range: [],
    };
    return jsonResponse(resp);
  }

  // --- Images ---
  if (method === "GET" && path.startsWith("/api/images/")) {
    // Tiny transparent PNG. Real demo images live under /demo/* (served by
    // Vite from public/), not behind /api/images/.
    const transparentPngBase64 =
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";
    const bytes = Uint8Array.from(atob(transparentPngBase64), (c) => c.charCodeAt(0));
    return new Response(bytes, {
      status: 200,
      headers: { "Content-Type": "image/png" },
    });
  }

  if (path.startsWith("/api/")) {
    return notAvailable();
  }

  return null;
}

function installDemoBackend(): void {
  const originalFetch = window.fetch.bind(window);

  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    let url: URL;
    let method: string;

    if (typeof input === "string") {
      url = new URL(input, window.location.origin);
      method = (init?.method ?? "GET").toUpperCase();
    } else if (input instanceof URL) {
      url = input;
      method = (init?.method ?? "GET").toUpperCase();
    } else {
      url = new URL(input.url, window.location.origin);
      method = (init?.method ?? input.method ?? "GET").toUpperCase();
    }

    if (!url.pathname.startsWith("/api/")) {
      return originalFetch(input, init);
    }

    let parsedBody: unknown = undefined;
    if (init?.body && typeof init.body === "string") {
      try {
        parsedBody = JSON.parse(init.body);
      } catch {
        parsedBody = init.body;
      }
    }

    const canned = await handleAsync(method, url.pathname, url.searchParams, parsedBody);
    if (canned) return canned;
    return originalFetch(input, init);
  };

  // eslint-disable-next-line no-console
  console.info(
    "%c[Ungate UI] Demo mode active — /api/* requests are stubbed; no real backend is reachable.",
    "color: #d97706; font-weight: bold;",
  );
}

export const IS_DEMO_MODE: boolean = import.meta.env.VITE_DEMO_MODE === "true";

if (IS_DEMO_MODE) {
  installDemoBackend();
}
