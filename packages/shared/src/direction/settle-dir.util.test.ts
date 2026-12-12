import { describe, expect, it } from "vitest";

import { SETTLING_WORD_COUNT } from "./direction.const";
import { settleDir } from "./settle-dir.util";
import type { TextDir } from "./text-dir.types";

const words = (word: string, count: number) =>
  Array.from({ length: count }, () => word).join(" ");

const ARABIC_TEN = `${words("كلمة", SETTLING_WORD_COUNT)} `;

describe("settleDir", () => {
  it("keeps the direction before it until it has its first words", () => {
    const text = words("كلمة", SETTLING_WORD_COUNT - 1);

    expect(settleDir(text, { fallback: "ltr", isFinal: false })).toEqual({
      dir: "ltr",
      isSettled: false,
    });
  });

  it("decides from the first words once it has them", () => {
    expect(settleDir(ARABIC_TEN, { fallback: "ltr", isFinal: false })).toEqual({
      dir: "rtl",
      isSettled: true,
    });
  });

  it("is not moved by the words after the first ones", () => {
    const text = `${ARABIC_TEN} ${words("word", 50)}`;

    expect(settleDir(text, { fallback: "ltr", isFinal: false }).dir).toBe(
      "rtl",
    );
    expect(settleDir(text, { fallback: "ltr", isFinal: true }).dir).toBe("rtl");
  });

  it("decides at the end with fewer words than that", () => {
    expect(settleDir("مرحبا بك", { fallback: "ltr", isFinal: true })).toEqual({
      dir: "rtl",
      isSettled: true,
    });
  });

  it("gives the direction before it when it ends with no letters", () => {
    expect(settleDir("١٢٣ —", { fallback: "rtl", isFinal: true }).dir).toBe(
      "rtl",
    );
    expect(settleDir("١٢٣ —", { fallback: "ltr", isFinal: true }).dir).toBe(
      "ltr",
    );
  });

  it("doesn't count a word that may still be growing", () => {
    const nine = words("كلمة", SETTLING_WORD_COUNT - 1);

    expect(
      settleDir(`${nine} كلم`, { fallback: "ltr", isFinal: false }).isSettled,
    ).toBe(false);
    expect(
      settleDir(`${nine} كلمة `, { fallback: "ltr", isFinal: false }).isSettled,
    ).toBe(true);
    expect(
      settleDir(`${nine} كلم`, { fallback: "ltr", isFinal: true }).isSettled,
    ).toBe(true);
  });

  it("changes at most once as a text grows, and ends as it does when final", () => {
    const text =
      "React هو مكتبة لبناء الواجهات التفاعلية وقد أصدرته شركة ميتا ولا يزال يتطور باستمرار ويضيف ميزات جديدة";

    for (const fallback of ["ltr", "rtl"] as const) {
      const seen: TextDir[] = [];

      for (let end = 1; end <= text.length; end += 1) {
        seen.push(
          settleDir(text.slice(0, end), { fallback, isFinal: false }).dir,
        );
      }
      const changes = seen.filter(
        (dir, index) => index > 0 && dir !== seen[index - 1],
      );

      expect(changes.length).toBeLessThanOrEqual(1);
      expect(seen.at(-1)).toBe(
        settleDir(text, { fallback, isFinal: true }).dir,
      );
    }
  });
});
