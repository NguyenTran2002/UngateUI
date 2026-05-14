// Model ID -> CSS variable name
const MODEL_COLOR_VAR: Record<string, string> = {
  "google/gemma-3-27b-it": "--accent-cyan",
  "phala/uncensored-24b": "--error",
  "moonshotai/kimi-k2.5": "--accent-amber",
  "z-ai/glm-5": "--accent-emerald",
  "openai/gpt-oss-120b": "--accent-violet",
  "google/gemini-3.1-pro-preview": "--accent-sky",
  "google/gemini-3.1-pro-preview:openrouter": "--accent-violet",
};

// Short display names for chart legends
export const MODEL_SHORT_NAMES: Record<string, string> = {
  "google/gemma-3-27b-it": "Gemma",
  "phala/uncensored-24b": "Venice",
  "moonshotai/kimi-k2.5": "Kimi",
  "z-ai/glm-5": "GLM",
  "openai/gpt-oss-120b": "GPT OSS",
  "google/gemini-3.1-pro-preview": "Gemini",
  "google/gemini-3.1-pro-preview:openrouter": "Gemini",
};

const FALLBACK_COLORS = [
  "--accent-cyan",
  "--accent-amber",
  "--accent-emerald",
  "--accent-violet",
  "--accent-sky",
  "--error",
];

export function getModelColor(modelId: string): string {
  const varName =
    MODEL_COLOR_VAR[modelId] ||
    FALLBACK_COLORS[
      Object.keys(MODEL_COLOR_VAR).length % FALLBACK_COLORS.length
    ];
  return getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
}

export function getModelName(modelId: string): string {
  return MODEL_SHORT_NAMES[modelId] || modelId.split("/").pop() || modelId;
}

// For search cost segments
export function getSearchCostColor(): string {
  return getComputedStyle(document.documentElement)
    .getPropertyValue("--text-muted")
    .trim();
}
