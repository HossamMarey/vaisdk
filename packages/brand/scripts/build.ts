// `pnpm brand:build [path/to/DESIGN.md]`: writes the generated brand files to `dist/`.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildBrand } from "../src/index.ts";

const fromHere = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

const designPath = resolve(process.argv[2] ?? fromHere("../../../DESIGN.md"));
const outputDir = fromHere("../dist/");

const { files, findings, ok } = buildBrand(readFileSync(designPath, "utf8"));

for (const { severity, path, message } of findings) {
  console.log(`${severity.padEnd(7)} ${path ? `${path}: ` : ""}${message}`);
}

if (ok) {
  mkdirSync(outputDir, { recursive: true });

  for (const [name, content] of Object.entries(files)) {
    writeFileSync(resolve(outputDir, name), content);
  }

  console.log(`Brand build wrote ${Object.keys(files).join(", ")}.`);
} else {
  console.error(`Brand build failed: fix the errors in ${designPath}`);
  process.exitCode = 1;
}
