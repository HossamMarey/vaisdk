import { expect, it } from "vitest";

import { lintSource } from "./lint-source";

it("reports an explicit `any` in a workspace TypeScript file", async () => {
  expect(
    await lintSource(
      "packages/shared/src/index.ts",
      "export const value: any = 1;\n",
    ),
  ).toEqual(["@typescript-eslint/no-explicit-any"]);
});
