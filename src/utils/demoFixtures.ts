// Pre-baked demo data shown when VITE_DEMO_MODE=true. Three conversations
// illustrate the main rendering surfaces: rich markdown, reasoning + cited
// search, and image attachments. Loaded by demoBackend.ts.

import type {
  Conversation,
  ConversationSettings,
  ConversationSummary,
  ImageAttachment,
  Message,
  MessageStats,
  ModelInfo,
  SettingsPreset,
} from "../types";

export const DEMO_MODEL: ModelInfo = {
  id: "demo/showcase-model",
  provider: "demo",
  display_name: "Demo Model",
  short_name: "Demo",
  provider_display: "Demo Provider",
  context_window: 128_000,
  input_price_per_m: 0.5,
  output_price_per_m: 1.5,
  badges: ["DEMO"],
  unsupported_params: [],
  supports_reasoning: true,
  supports_reasoning_effort: false,
  supports_reasoning_toggle: false,
  supports_vision: true,
  supports_video: false,
  supports_file_upload: false,
  uses_responses_api: false,
};

export const DEMO_SETTINGS: ConversationSettings = {
  model_id: DEMO_MODEL.id,
  system_prompt:
    "You are a helpful assistant. (Demo mode — no backend is connected; replies are canned.)",
  include_current_date: false,
  temperature: 0.7,
  top_p: 1,
  top_k: 0,
  min_p: 0,
  max_tokens: 4096,
  presence_penalty: 0,
  frequency_penalty: 0,
  repetition_penalty: 1,
  stop: [],
  reasoning_effort: null,
  reasoning_enabled: null,
};

export const DEMO_PRESET: SettingsPreset = {
  id: "demo-preset",
  name: "Default",
  model_id: DEMO_MODEL.id,
  is_default: true,
  settings: DEMO_SETTINGS,
  system_prompt_tokens: 28,
  created_at: "2026-01-01T00:00:00.000Z",
  updated_at: "2026-01-01T00:00:00.000Z",
};

function stats(input: number, output: number, ms: number, reasoning = 0): MessageStats {
  const cost =
    (input * DEMO_MODEL.input_price_per_m) / 1_000_000 +
    ((output + reasoning) * DEMO_MODEL.output_price_per_m) / 1_000_000;
  return {
    input_tokens: input,
    output_tokens: output + reasoning,
    cost_usd: cost,
    generation_time_ms: ms,
    tps: ms > 0 ? ((output + reasoning) / ms) * 1000 : 0,
    user_message_tokens: input,
    assistant_tokens: output,
    ...(reasoning > 0 ? { reasoning_tokens: reasoning } : {}),
  };
}

const LAKE_IMAGE: ImageAttachment = {
  file_id: "demo-lake",
  url: "/demo/lake.jpg",
  media_type: "image/jpeg",
  width: 1600,
  height: 1067,
  type: "image",
};

// --- Conversation 1: rich rendering ---

const WELCOME_MESSAGES: Message[] = [
  {
    role: "user",
    content: "Show me what markdown, code, and math look like in this UI.",
    created_at: "2026-05-14T17:00:00.000Z",
  },
  {
    role: "assistant",
    content: [
      "Sure — here's a quick tour of the rendering pipeline.",
      "",
      "## Markdown features",
      "",
      "- **Bold**, *italic*, and `inline code` all render.",
      "- Ordered and unordered lists nest cleanly.",
      "- Links like [Ungate UI on GitHub](https://github.com/NguyenTran2002/UngateUI) are styled.",
      "",
      "## Code blocks",
      "",
      "```ts",
      "function greet(name: string): string {",
      "  return `Hello, ${name}!`;",
      "}",
      "",
      "console.log(greet(\"world\"));",
      "```",
      "",
      "## Math (KaTeX)",
      "",
      "Inline math like $E = mc^2$ works, and so do display blocks:",
      "",
      "$$",
      "\\int_{-\\infty}^{\\infty} e^{-x^2}\\, dx = \\sqrt{\\pi}",
      "$$",
      "",
      "That's it — every assistant message in this UI flows through the same renderer.",
    ].join("\n"),
    stats: stats(42, 168, 2400),
    created_at: "2026-05-14T17:00:03.000Z",
  },
];

// --- Conversation 2: reasoning + sources ---

const REASONING_MESSAGES: Message[] = [
  {
    role: "user",
    content: "What were the headline announcements at WWDC 2025?",
    search: {
      enabled: true,
      mode: "standard",
      queries: [
        { q: "WWDC 2025 keynote announcements summary", recency: "year" },
        { q: "Apple WWDC 2025 new features iOS macOS" },
      ],
      results: [
        {
          title: "WWDC 2025 keynote: everything Apple announced",
          url: "https://www.theverge.com/wwdc-2025-keynote-recap",
          snippet:
            "Apple opened WWDC 2025 with a redesigned iOS, a major Siri overhaul, and on-device foundation models accessible to developers.",
          date: "2025-06-09",
        },
        {
          title: "Apple Intelligence expands in iOS 19",
          url: "https://www.apple.com/newsroom/wwdc25-apple-intelligence",
          snippet:
            "iOS 19 introduces a new system-wide writing surface, smarter Image Playground, and a dedicated coding assistant in Xcode.",
          date: "2025-06-09",
        },
        {
          title: "macOS 16 announced with cross-device continuity overhaul",
          url: "https://9to5mac.com/macos-16-wwdc-2025",
          snippet:
            "macOS 16 ships a redesigned Control Center, native window tiling, and full iPhone mirroring with drag-and-drop.",
          date: "2025-06-09",
        },
      ],
      cost_usd: 0.015,
      source_start_index: 1,
    },
    created_at: "2026-05-14T17:05:00.000Z",
  },
  {
    role: "assistant",
    reasoning_content: [
      "The user wants the headline items, not an exhaustive list. I should pull the marquee announcements from the keynote recap and group them by platform so the answer scans quickly.",
      "",
      "Sources 1 and 2 cover the cross-platform Apple Intelligence story; source 3 covers macOS specifically. I'll lead with the biggest theme (on-device AI / Apple Intelligence) and then list per-platform highlights.",
    ].join("\n"),
    content: [
      "Here are the marquee announcements from the WWDC 2025 keynote:",
      "",
      "- **Apple Intelligence expansion.** On-device foundation models are now accessible to third-party developers, and a system-wide writing surface ships with iOS 19. [Source 1, 2]",
      "- **iOS 19.** Redesigned Siri, smarter Image Playground, and a new coding assistant in Xcode. [Source 2]",
      "- **macOS 16.** Native window tiling, a redesigned Control Center, and full iPhone mirroring with drag-and-drop continuity. [Source 3]",
      "",
      "The through-line was deeper AI integration without sending data off-device — a clear pitch to privacy-conscious users and to developers who want local inference.",
    ].join("\n"),
    stats: stats(310, 142, 3100, 96),
    created_at: "2026-05-14T17:05:08.000Z",
  },
];

// --- Conversation 3: image attachment ---

const IMAGE_MESSAGES: Message[] = [
  {
    role: "user",
    content: "Beautiful spot. Where is this?",
    images: [LAKE_IMAGE],
    created_at: "2026-05-14T17:10:00.000Z",
  },
  {
    role: "assistant",
    content: [
      "That's **Lago di Braies** (Pragser Wildsee) in the Dolomites, in South Tyrol, northern Italy.",
      "",
      "A few tells in the photo:",
      "",
      "- The wooden rowboats with the painted number — the lake is famous for the rental fleet at the small boathouse on the north shore.",
      "- The steep, near-vertical limestone walls of the Croda del Becco rising directly out of the water.",
      "- The vivid turquoise color, which comes from glacial silt and is most intense in early summer.",
      "",
      "Best time to visit is mid-June to early September; the lake freezes over by late autumn.",
    ].join("\n"),
    stats: stats(1024, 184, 2700),
    created_at: "2026-05-14T17:10:04.000Z",
  },
];

// --- Conversation assembly ---

function makeConversation(
  id: string,
  title: string,
  messages: Message[],
  updated_at: string,
): Conversation {
  const user_msg_tokens = messages
    .filter((m) => m.role === "user")
    .reduce((s, m) => s + (m.stats?.user_message_tokens ?? Math.ceil(m.content.length / 4)), 0);
  const asst_msg_tokens = messages
    .filter((m) => m.role === "assistant")
    .reduce((s, m) => s + (m.stats?.assistant_tokens ?? 0), 0);
  const total_cost = messages.reduce((s, m) => s + (m.stats?.cost_usd ?? 0), 0)
    + messages.reduce((s, m) => s + (m.search?.cost_usd ?? 0), 0);

  return {
    id,
    title,
    model: DEMO_MODEL.id,
    folder_id: null,
    preset_id: DEMO_PRESET.id,
    is_hidden: false,
    is_starred: false,
    updated_at,
    messages,
    settings: { ...DEMO_SETTINGS },
    stats: {
      total_cost_usd: total_cost,
      context_tokens: user_msg_tokens + asst_msg_tokens,
    },
  };
}

export const DEMO_CONVERSATIONS: Conversation[] = [
  makeConversation(
    "demo-welcome",
    "Welcome to Ungate UI",
    WELCOME_MESSAGES,
    "2026-05-14T17:00:03.000Z",
  ),
  makeConversation(
    "demo-reasoning",
    "WWDC 2025 highlights",
    REASONING_MESSAGES,
    "2026-05-14T17:05:08.000Z",
  ),
  makeConversation(
    "demo-image",
    "Where is this place?",
    IMAGE_MESSAGES,
    "2026-05-14T17:10:04.000Z",
  ),
];

export function toSummary(c: Conversation): ConversationSummary {
  return {
    id: c.id,
    title: c.title,
    model: c.model,
    folder_id: c.folder_id,
    preset_id: c.preset_id,
    is_hidden: c.is_hidden,
    is_starred: c.is_starred,
    updated_at: c.updated_at,
    message_count: c.messages.length,
    stats: c.stats,
  };
}

// Canned reply produced by the fake SSE stream for new user messages.
export const DEMO_STREAMED_REPLY: string = [
  "Thanks for trying out Ungate UI.",
  "",
  "This response is canned — demo mode runs entirely in the browser with no backend connected, so I can't actually answer your question. What you _can_ see here is the streaming UI itself: token-by-token rendering, the stats footer below the message, and the input bar's stop/regenerate controls.",
  "",
  "Browse the three pre-baked conversations in the sidebar to see markdown, reasoning + sources, and image attachments rendered end-to-end.",
].join("\n");
