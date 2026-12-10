import { describe, expect, it } from "vitest";

import { findOpenFence } from "../index";

describe("findOpenFence", () => {
  it.each([
    ["a fence", "```js\ncode", 0],
    ["a tilde fence", "~~~\ncode", 0],
    ["a fence that is half closed", "````\ncode\n```", 0],
    ["a fence in a quote", "> Look:\n> ```js\n> code", 8],
    ["a fence in a list", "- ```js\n  code", 0],
    ["the second fence in a list", "- ```\n  a\n  ```\n- ```\n  b", 16],
  ])("finds %s still open", (_, source, offset) => {
    expect(findOpenFence(source)).toBe(offset);
  });

  it.each([
    ["no fence", "Just words."],
    ["a closed fence", "```js\ncode\n```"],
    ["a closed fence in a quote", "> ```js\n> code\n> ```\n> And on."],
    ["a closed fence in a list", "- ~~~\n  code\n  ~~~\n- And on."],
    ["a closed fence with Windows line ends", "```js\r\ncode\r\n```\r\nOn."],
    ["a fence its quote ended", "> ```\n> code\n\nAnd on."],
    ["a fence its list item ended", "- ```\n  code\n- And on."],
  ])("finds none after %s", (_, source) => {
    expect(findOpenFence(source)).toBeUndefined();
  });
});
