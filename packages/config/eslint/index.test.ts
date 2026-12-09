import { fileURLToPath } from "node:url";

import { ESLint } from "eslint";
import { expect, it } from "vitest";

import config from "./index.js";

const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));

it("reports an explicit `any` in a workspace TypeScript file", async () => {
  const eslint = new ESLint({
    cwd: REPO_ROOT,
    overrideConfigFile: true,
    overrideConfig: config,
  });

  const [result] = await eslint.lintText("export const value: any = 1;\n", {
    filePath: "packages/shared/src/index.ts",
  });

  expect(result?.messages.map((message) => message.ruleId)).toEqual([
    "@typescript-eslint/no-explicit-any",
  ]);
});
