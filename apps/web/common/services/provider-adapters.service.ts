import "server-only";

import type { ProviderId } from "@sahm/shared";

import { googleAdapter } from "./google-adapter.service";
import type { ProviderAdapter } from "./provider-adapter.interface";

/** Every Provider on the allowlist has one, or this doesn't type-check. */
export const providerAdapters: Record<ProviderId, ProviderAdapter> = {
  google: googleAdapter,
};
