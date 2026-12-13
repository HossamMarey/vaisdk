import { cn as copiedCn } from "cn";
import { expect, it } from "vitest";

import { cn } from "./cn.util";

it("lets the later of two conflicting Tailwind utilities win", () => {
  const isActive = false;

  expect(
    cn("text-start font-medium", isActive && "underline", "text-end"),
  ).toBe("font-medium text-end");
});

it.each(["text-body-sm", "text-body-md", "text-body-md-ar", "text-label"])(
  "keeps the Brand type size %s beside a text color",
  (size) => {
    expect(cn(size, "text-on-surface")).toBe(`${size} text-on-surface`);
  },
);

it("lets the later of two Brand type sizes win", () => {
  expect(cn("text-body-md", "text-body-sm")).toBe("text-body-sm");
});

it.each([
  ["duration-micro", "duration-enter"],
  ["duration-100", "duration-micro"],
  ["delay-75", "delay-stagger"],
  ["ease-in-out", "ease-enter"],
  ["ease-standard", "ease-exit"],
])("lets a later Motion token win over %s", (earlier, later) => {
  expect(cn(earlier, later)).toBe(later);
});

it("lets a Brand spacing override shadcn's numbered spacing", () => {
  expect(cn("px-3 py-2 gap-2.5", "p-lg gap-xs")).toBe("p-lg gap-xs");
});

it("is what a copied shadcn component gets from its `cn` import", () => {
  expect(copiedCn("text-body-sm", "text-on-surface")).toBe(
    "text-body-sm text-on-surface",
  );
});
