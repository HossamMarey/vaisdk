import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("./diff-summary.js", import.meta.url));

const summarizeDiff = (before: string, after: string) => {
  const directory = mkdtempSync(path.join(tmpdir(), "design-"));
  const beforeFile = path.join(directory, "before.md");
  const afterFile = path.join(directory, "after.md");
  writeFileSync(beforeFile, before);
  writeFileSync(afterFile, after);
  return spawnSync(process.execPath, [SCRIPT, beforeFile, afterFile], {
    encoding: "utf8",
  });
};

const BASE = `---
name: Test
colors:
  primary: "#112233"
  on-primary: "#ffffff"
rounded:
  sm: 6px
---
`;

it("says there are no token changes when the tokens are the same", () => {
  const result = summarizeDiff(
    BASE,
    `${BASE}\n## Overview\n\nOnly the prose changed.\n`,
  );

  expect(result.status).toBe(0);
  expect(result.stdout).toBe("## Brand token changes\n\nNo token changes.\n");
});

it("lists every added, removed and modified token with its group", () => {
  const after = BASE.replace("#112233", "#445566")
    .replace('  on-primary: "#ffffff"\n', "")
    .replace("  sm: 6px\n", "  sm: 6px\n  md: 10px\n");

  const result = summarizeDiff(BASE, after);

  expect(result.status).toBe(0);
  expect(result.stdout).toBe(
    [
      "## Brand token changes",
      "",
      "| Group | Token | Change |",
      "| --- | --- | --- |",
      "| colors | `on-primary` | removed |",
      "| colors | `primary` | modified |",
      "| rounded | `md` | added |",
      "",
    ].join("\n"),
  );
});

// design.md exits 1 here. Failing the job is the lint step's work, not this one's.
it("still summarizes when the new file has more errors than the old one", () => {
  const broken = `${BASE.replace("\n---\n", '\ncomponents:\n  button:\n    textColor: "{colors.missing}"\n---\n')}`;

  const result = summarizeDiff(BASE, broken);

  expect(result.status).toBe(0);
  expect(result.stdout).toContain("| components | `button` | added |");
});

it("fails with design.md's message when a file can't be read", () => {
  const result = spawnSync(
    process.execPath,
    [SCRIPT, "missing.md", "missing.md"],
    {
      encoding: "utf8",
    },
  );

  expect(result.status).not.toBe(0);
  expect(result.stderr).toMatch(/^Error: "missing\.md" not found/);
  expect(result.stdout).toBe("");
});
