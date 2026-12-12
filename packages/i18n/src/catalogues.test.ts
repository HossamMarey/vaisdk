import { parse } from "@formatjs/icu-messageformat-parser";
import { describe, expect, it } from "vitest";

import ar from "./ar.json";
import en from "./en.json";

interface Catalogue {
  [key: string]: string | Catalogue;
}

/** Every message in a catalogue, by its dotted key. */
const flatten = (catalogue: Catalogue, prefix = ""): Map<string, string> => {
  const messages = new Map<string, string>();

  for (const [key, value] of Object.entries(catalogue)) {
    const path = prefix ? `${prefix}.${key}` : key;

    if (typeof value === "string") {
      messages.set(path, value);
    } else {
      for (const [nestedPath, message] of flatten(value, path)) {
        messages.set(nestedPath, message);
      }
    }
  }

  return messages;
};

const english = flatten(en);
const arabic = flatten(ar);

describe("message catalogues", () => {
  it("hold the same keys in both languages", () => {
    expect([...arabic.keys()].sort()).toEqual([...english.keys()].sort());
  });

  it.each([
    ["English", english],
    ["Arabic", arabic],
  ])("hold only %s messages that parse as ICU", (_language, messages) => {
    for (const [key, message] of messages) {
      expect(() => parse(message), key).not.toThrow();
    }
  });
});
