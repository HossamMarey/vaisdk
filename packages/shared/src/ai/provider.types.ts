/** One AI model a Provider offers. */
export interface ModelInfo {
  /** The ID the Provider's API knows it by. */
  id: string;
  name: string;
  /** Whether it reasons before answering, so Effort means something to it. */
  isReasoning: boolean;
}

/** One AI company on the allowlist, and its Models. */
export interface ProviderInfo {
  name: string;
  /** Where a person gets an API key. */
  keyPageUrl: string;
  /** The ID of the low-cost Model chosen when the person hasn't picked one. */
  defaultModelId: string;
  models: readonly ModelInfo[];
}
