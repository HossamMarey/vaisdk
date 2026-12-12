import { describe, expect, it } from "vitest";

import { getLineDirs } from "./get-line-dirs.util";

const ARABIC = "هذه جملة عربية طويلة بما يكفي لأن تحدد اتجاهها وحدها دون غيرها";
const ENGLISH =
  "This is a long enough English sentence to settle its own direction";

describe("getLineDirs", () => {
  it("gives each line the direction of its first words", () => {
    expect(getLineDirs([ENGLISH, ARABIC], { inherited: "ltr" })).toEqual([
      "ltr",
      "rtl",
    ]);
  });

  it("starts the first line from the inherited direction, and a line with no letters follows the one before it", () => {
    expect(getLineDirs(["123", ARABIC, "—"], { inherited: "ltr" })).toEqual([
      "ltr",
      "rtl",
      "rtl",
    ]);
  });

  it("keeps a line that isn't clear yet in the direction before it", () => {
    expect(getLineDirs([ARABIC, "ok"], { inherited: "ltr" })).toEqual([
      "rtl",
      "rtl",
    ]);
  });

  it("makes a line of code left to right, and lets it pass the direction on", () => {
    expect(
      getLineDirs([ARABIC, undefined, "123"], { inherited: "ltr" }),
    ).toEqual(["rtl", "ltr", "rtl"]);
  });

  it("gives an empty line the empty direction, and the next one carries on from the line before it", () => {
    expect(
      getLineDirs([ARABIC, "", "123"], { inherited: "ltr", emptyDir: "ltr" }),
    ).toEqual(["rtl", "ltr", "rtl"]);
  });
});
