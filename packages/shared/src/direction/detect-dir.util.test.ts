import { describe, expect, it } from "vitest";

import { detectDir } from "./detect-dir.util";

describe("detectDir", () => {
  it.each([
    ["Arabic", "مرحبا بك في سهم", "rtl"],
    ["English", "Welcome to Sahm", "ltr"],
    [
      "mostly Arabic with one English term",
      "React هو مكتبة لبناء الواجهات",
      "rtl",
    ],
    [
      "mostly English with a few Arabic words",
      "Use the word مرحبا to greet",
      "ltr",
    ],
    [
      "Arabic that opens with an English term",
      "React Hooks هي دوال تتيح لك استخدام الحالة",
      "rtl",
    ],
    ["Arabic that opens with a number", "123 مستخدم سجلوا الدخول اليوم", "rtl"],
    ["Arabic that opens with punctuation", "— هذا اقتباس من الكتاب", "rtl"],
    [
      "English that opens with Arabic digits",
      "١٢٣ users signed in today",
      "ltr",
    ],
  ] as const)("reads %s", (_, text, dir) => {
    expect(detectDir(text, dir === "rtl" ? "ltr" : "rtl")).toBe(dir);
  });

  it.each([
    ["Arabic first", "مرحبا hello", "rtl"],
    ["English first", "hello مرحبا", "ltr"],
    [
      "a longer even split, Arabic first",
      "أنا I أحب love البرمجة coding",
      "rtl",
    ],
    [
      "a longer even split, English first",
      "I أنا love أحب coding البرمجة",
      "ltr",
    ],
  ] as const)("breaks a tie by the first letter: %s", (_, text, dir) => {
    expect(detectDir(text, dir === "rtl" ? "ltr" : "rtl")).toBe(dir);
  });

  it.each(["", "   ", "١٢٣٤", "—", "123 !?", "😀"])(
    "gives the fallback for %j, which has no letters",
    (text) => {
      expect(detectDir(text, "rtl")).toBe("rtl");
      expect(detectDir(text, "ltr")).toBe("ltr");
    },
  );

  it("counts a word once, whatever its length", () => {
    // One long Arabic word against two short English ones.
    expect(detectDir("مستشفيات is ok", "rtl")).toBe("ltr");
  });

  it("counts a word with marks and an apostrophe as one", () => {
    expect(detectDir("don't won't can't مرحباً", "rtl")).toBe("ltr");
  });

  it("ignores letters of other scripts when counting, but not when breaking a tie", () => {
    expect(detectDir("привет مرحبا مرحبا", "ltr")).toBe("rtl");
    expect(detectDir("привет мир", "rtl")).toBe("ltr");
  });
});
