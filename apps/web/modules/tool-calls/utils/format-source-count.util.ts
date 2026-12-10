import { TOOL_CALLS_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

const AR_PLURAL_RULES = new Intl.PluralRules("ar");

export const formatSourceCount = (count: number, locale: Locale): string => {
  if (locale === "en") {
    const copy = TOOL_CALLS_COPY.en;

    return count === 1
      ? copy.sourceCountOne
      : copy.sourceCountOther.replace("{count}", String(count));
  }

  const copy = TOOL_CALLS_COPY.ar;
  const category = AR_PLURAL_RULES.select(count);

  if (category === "one") {
    return copy.sourceCountOne;
  }
  if (category === "two") {
    return copy.sourceCountTwo;
  }
  if (category === "few") {
    return copy.sourceCountFew.replace("{count}", String(count));
  }

  return copy.sourceCountOther.replace("{count}", String(count));
};

export const extractSourceHost = (url: string): string => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};
