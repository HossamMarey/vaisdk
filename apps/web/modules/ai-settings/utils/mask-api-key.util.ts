const MASK_PREFIX = "••••••••";
const VISIBLE_SUFFIX_LENGTH = 4;

/** Shows only the last few characters of a saved key, never the whole secret. */
export const maskApiKey = (apiKey: string): string =>
  apiKey.length > VISIBLE_SUFFIX_LENGTH
    ? `${MASK_PREFIX}${apiKey.slice(-VISIBLE_SUFFIX_LENGTH)}`
    : MASK_PREFIX;
