import type { ProviderInfo } from "./provider.types";

/**
 * The allowlist: the only Providers and Models Sahm will call. A new Provider
 * is an entry here, plus its adapter in each app's server.
 */
export const PROVIDERS = {
  google: {
    name: "Google",
    keyPageUrl: "https://aistudio.google.com/apikey",
    defaultModelId: "gemini-3.5-flash-lite",
    models: [
      {
        id: "gemini-3.1-flash-lite",
        name: "Gemini 3.1 Flash-Lite",
        isReasoning: true,
      },
      {
        id: "gemini-3.5-flash-lite",
        name: "Gemini 3.5 Flash-Lite",
        isReasoning: true,
      },
      {
        id: "gemini-4-hydrogen",
        name: "Gemini 4 Hydrogen",
        isReasoning: true,
      },
      { id: "gemini-4-neon", name: "Gemini 4 Neon", isReasoning: true },
    ],
  },
  openai: {
    name: "OpenAI",
    keyPageUrl: "https://platform.openai.com/settings/organization/api-keys",
    defaultModelId: "gpt-6-luna",
    models: [
      { id: "gpt-6-luna", name: "GPT-6 Luna", isReasoning: true },
      { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", isReasoning: true },
      { id: "gpt-6.2-sol", name: "GPT-6.2 Sol", isReasoning: true },
    ],
  },
  anthropic: {
    name: "Anthropic",
    keyPageUrl: "https://platform.claude.com/keys/api-keys",
    defaultModelId: "claude-haiku-5-5",
    models: [
      { id: "claude-haiku-5-5", name: "Claude Haiku 5.5", isReasoning: true },
      { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", isReasoning: true },
      { id: "claude-opus-5-5", name: "Claude Opus 5.5", isReasoning: true },
    ],
  },
} as const satisfies Record<string, ProviderInfo>;

export type ProviderId = keyof typeof PROVIDERS;
