import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { lintSource } from "../eslint/lint-source";

const SCRIPT = fileURLToPath(new URL("./gen-module.js", import.meta.url));

const genModule = (...args: string[]) =>
  spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });

/** One level down, so a name that escapes it still lands in a temp folder. */
const createTargetDir = () => {
  const targetDir = path.join(
    mkdtempSync(path.join(tmpdir(), "gen-module-")),
    "modules",
  );
  mkdirSync(targetDir);
  return targetDir;
};

describe("pnpm gen:module <name>", () => {
  it("creates a Module with the standard folders and a Public API", () => {
    const targetDir = createTargetDir();

    const result = genModule("demo-feature", "--target-dir", targetDir);

    expect(result.status).toBe(0);
    expect(readdirSync(path.join(targetDir, "demo-feature")).sort()).toEqual([
      "components",
      "constants",
      "hooks",
      "index.ts",
      "queries",
      "services",
      "store",
      "types",
    ]);
  });

  it("creates a Module that lints with zero findings", async () => {
    const targetDir = createTargetDir();
    genModule("demo-feature", "--target-dir", targetDir);

    const sourceFiles = readdirSync(targetDir, {
      recursive: true,
      encoding: "utf8",
    }).filter((file) => /\.tsx?$/.test(file));
    const findings = await Promise.all(
      sourceFiles.map((file) =>
        lintSource(
          `apps/web/modules/${file.replaceAll("\\", "/")}`,
          readFileSync(path.join(targetDir, file), "utf8"),
        ),
      ),
    );

    expect(sourceFiles).not.toHaveLength(0);
    expect(findings.flat()).toEqual([]);
  });

  it.each([
    "DemoFeature",
    "demoFeature",
    "demo_feature",
    "demo feature",
    "demo-",
    "-demo",
    "demo/feature",
    "..",
  ])("refuses the name %j and writes nothing", (name) => {
    const targetDir = createTargetDir();

    const result = genModule("--target-dir", targetDir, "--", name);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain(`"${name}" is not kebab-case`);
    expect(readdirSync(targetDir)).toEqual([]);
    expect(readdirSync(path.dirname(targetDir))).toEqual(["modules"]);
  });

  it("refuses a Module that already exists and leaves it as it was", () => {
    const targetDir = createTargetDir();
    const publicApi = path.join(targetDir, "chat", "index.ts");
    genModule("chat", "--target-dir", targetDir);
    writeFileSync(publicApi, "export const KEPT = true;");

    const result = genModule("chat", "--target-dir", targetDir);

    expect(result.status).toBe(1);
    expect(result.stderr).toContain('The "chat" Module already exists');
    expect(readFileSync(publicApi, "utf8")).toBe("export const KEPT = true;");
  });

  it.each([[[]], [["chat", "history"]]])(
    "shows how to use it when given the names %j",
    (names) => {
      const targetDir = createTargetDir();

      const result = genModule(...names, "--target-dir", targetDir);

      expect(result.status).toBe(1);
      expect(result.stderr).toContain("Usage: pnpm gen:module <name>");
      expect(readdirSync(targetDir)).toEqual([]);
    },
  );
});
