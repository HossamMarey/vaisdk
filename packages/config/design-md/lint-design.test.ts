import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { expect, it } from "vitest";

const SCRIPT = fileURLToPath(new URL("./lint-design.js", import.meta.url));

const lintDesign = (designMd: string) => {
  const file = path.join(
    mkdtempSync(path.join(tmpdir(), "design-")),
    "DESIGN.md",
  );
  writeFileSync(file, designMd);
  return spawnSync(process.execPath, [SCRIPT, file], { encoding: "utf8" });
};

const VALID = `---
name: Test
colors:
  primary: "#112233"
  on-primary: "#ffffff"
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
---
`;

it("passes a DESIGN.md with no errors", () => {
  expect(lintDesign(VALID).status).toBe(0);
});

it("fails on a broken token reference and says which one", () => {
  const result = lintDesign(
    VALID.replace("{colors.primary}", "{colors.missing}"),
  );

  expect(result.status).toBe(1);
  expect(result.stdout).toContain("{colors.missing}");
});

// design.md only warns about these and exits 0, yet no token survives.
it.each([
  ["has a YAML syntax error", VALID.replace('"#112233"', '"#112233')],
  ["has no front matter", "# Just prose\n"],
])("fails when the file %s", (_case, designMd) => {
  const result = lintDesign(designMd);

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("No Brand tokens could be read");
});
