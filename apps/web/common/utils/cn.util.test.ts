import { expect, it } from "vitest";

import { cn } from "./cn.util";

it("lets the later of two conflicting Tailwind utilities win", () => {
  const isActive = false;

  expect(
    cn("text-start font-medium", isActive && "underline", "text-end"),
  ).toBe("font-medium text-end");
});
