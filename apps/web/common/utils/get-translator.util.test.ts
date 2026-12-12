import { describe, expect, it } from "vitest";

import { getTranslator } from "./get-translator.util";

describe("getTranslator", () => {
  it("reads a namespace of the catalogue in the UI locale", () => {
    expect(getTranslator("en", "chat")("sendLabel")).toBe("Send");
    expect(getTranslator("ar", "chat")("sendLabel")).toBe("إرسال");
  });

  it("writes plural counts for the locale with Western digits", () => {
    const t = getTranslator("ar", "toolCalls");

    expect(t("searchedSources", { count: 3 })).toBe("تم البحث في 3 مصادر");
    expect(t("searchedSources", { count: 11 })).toBe("تم البحث في 11 مصدراً");
  });

  it("fails typecheck for a key the catalogue doesn't have", () => {
    const t = getTranslator("en", "chat");
    // Never called: this only has to compile, and `@ts-expect-error` fails
    // the typecheck if the misspelled key stops being rejected.
    const readMisspelledKey = () =>
      // @ts-expect-error not a message key
      t("sendLabell");

    expect(readMisspelledKey).toBeTypeOf("function");
  });
});
