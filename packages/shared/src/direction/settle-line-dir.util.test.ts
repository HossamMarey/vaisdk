import { describe, expect, it } from "vitest";

import { settleLineDir } from "./settle-line-dir.util";
import type { TextDir } from "./text-dir.types";

const FALLBACKS = ["ltr", "rtl"] as const;

const dirOf = (line: string, fallback: TextDir) =>
  settleLineDir(line, { fallback });

/** What the line shows after each character typed. */
const typeOut = (line: string, fallback: TextDir): TextDir[] =>
  Array.from({ length: line.length }, (_, at) =>
    dirOf(line.slice(0, at + 1), fallback),
  );

const countChanges = (dirs: TextDir[]) =>
  dirs.filter((dir, at) => at > 0 && dir !== dirs[at - 1]).length;

describe("settleLineDir", () => {
  it.each(FALLBACKS)(
    "makes a short Arabic line right to left, after an %s one",
    (fallback) => {
      expect(dirOf("مرحبا", fallback)).toBe("rtl");
      expect(dirOf("مرحبا بك", fallback)).toBe("rtl");
      expect(dirOf("React هو مكتبة", fallback)).toBe("rtl");
    },
  );

  it.each(FALLBACKS)(
    "makes a line left to right once three English words outnumber its Arabic ones, after an %s one",
    (fallback) => {
      expect(dirOf("Hello to you", fallback)).toBe("ltr");
      expect(dirOf("The word مرحبا means hello", fallback)).toBe("ltr");
    },
  );

  it.each(FALLBACKS)(
    "keeps the direction before a line that isn't clear yet (%s)",
    (fallback) => {
      expect(dirOf("", fallback)).toBe(fallback);
      expect(dirOf("123 —", fallback)).toBe(fallback);
      // Two English names, as an Arabic sentence often opens with.
      expect(dirOf("Next.js", fallback)).toBe(fallback);
    },
  );

  it("has always decided by its fifth word", () => {
    for (const mix of Array.from({ length: 32 }, (_, bits) => bits)) {
      const line = Array.from({ length: 5 }, (_, at) =>
        mix & (1 << at) ? "كلمة" : "word",
      ).join(" ");

      expect(dirOf(line, "ltr")).toBe(dirOf(line, "rtl"));
    }
  });

  it.each([
    "React هو مكتبة لبناء واجهات المستخدم التفاعلية وهي سهلة جدا",
    "Next.js هو إطار عمل",
    "The word مرحبا means hello in Arabic, and كيف حالك too",
    "مرحبا, can you help me with this, please, my friend",
    "word كلمة word كلمة word كلمة word كلمة word كلمة word word",
    "a b c مرحبا مرحبا مرحبا مرحبا مرحبا",
  ])(
    "changes at most once as %j is typed, and reads the same whatever it follows once clear",
    (line) => {
      for (const fallback of FALLBACKS) {
        const seen = [fallback, ...typeOut(line, fallback)];

        expect(countChanges(seen)).toBeLessThanOrEqual(1);
        // What a line was given once, it keeps when asked again from there.
        expect(dirOf(line, dirOf(line, fallback))).toBe(dirOf(line, fallback));
      }
    },
  );
});
