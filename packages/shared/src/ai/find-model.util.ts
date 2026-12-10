import { PROVIDERS } from "./provider.const";
import type { ProviderId } from "./provider.const";
import type { ModelInfo } from "./provider.types";

export const isProviderId = (value: string): value is ProviderId =>
  Object.hasOwn(PROVIDERS, value);

/** The Provider's Model with this ID, if it has one. */
export const findModel = (
  providerId: ProviderId,
  modelId: string,
): ModelInfo | undefined =>
  PROVIDERS[providerId].models.find(({ id }) => id === modelId);
