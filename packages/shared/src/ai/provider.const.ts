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
} as const satisfies Record<string, ProviderInfo>;

export type ProviderId = keyof typeof PROVIDERS;
