import { API_KEY_HEADER, keyCheckResponseSchema } from "@sahm/shared";
import type {
  KeyCheckRequest,
  ProviderErrorCode,
  ProviderId,
} from "@sahm/shared";

import { KEY_CHECK_API_PATH } from "../constants/key-check.const";

/** What a request header can carry; anything else is certainly not a key. */
const HEADER_SAFE = /^[!-~]+$/;

/**
 * Prefixes that clearly identify one Provider's key. Checked in order so
 * `sk-ant-` matches Anthropic before `sk-` matches OpenAI.
 */
const KNOWN_PROVIDER_PREFIXES = [
  { provider: "anthropic", prefix: "sk-ant-" },
  { provider: "openai", prefix: "sk-" },
  { provider: "google", prefix: "AIza" },
] as const;

const isOtherProviderKey = (provider: ProviderId, apiKey: string): boolean => {
  const match = KNOWN_PROVIDER_PREFIXES.find(({ prefix }) =>
    apiKey.startsWith(prefix),
  );

  return match !== undefined && match.provider !== provider;
};

/** Asks our server to test a key: `undefined` if it works, else why not. */
export const checkApiKey = async ({
  provider,
  apiKey,
  signal,
}: {
  provider: ProviderId;
  apiKey: string;
  signal: AbortSignal;
}): Promise<ProviderErrorCode | undefined> => {
  if (!HEADER_SAFE.test(apiKey) || isOtherProviderKey(provider, apiKey)) {
    return "invalid_key";
  }
  let response: Response;

  try {
    response = await fetch(KEY_CHECK_API_PATH, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        [API_KEY_HEADER]: apiKey,
      },
      body: JSON.stringify({ provider } satisfies KeyCheckRequest),
      signal,
    });
  } catch {
    return "network";
  }
  const result = keyCheckResponseSchema.safeParse(
    await response.json().catch(() => undefined),
  ).data;

  if (!result) {
    return "unknown";
  }
  return "error" in result ? result.error : undefined;
};
