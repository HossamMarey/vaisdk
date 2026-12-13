import {
  type DesignSystemState,
  type Finding,
  lint,
} from "@google/design.md/linter";

import { generateComponentsTs } from "./component-tokens.util.ts";
import { generateTokensJson } from "./dtcg-json.util.ts";
import { generateTokensTs } from "./native-tokens.util.ts";
import {
  isDroppedMotionWarning,
  readMotionTokens,
} from "./motion-tokens.util.ts";
import { generateMotionTs } from "./motion-ts.util.ts";
import { findUnconvertibleSizes } from "./native-values.util.ts";
import { findParseError } from "./parse-error.util.ts";
import {
  findMissingShadcnTokens,
  generateShadcnCss,
} from "./shadcn-css.util.ts";
import { findMissingTailwindTypes } from "./tailwind-names-css.util.ts";
import { generateThemeCss } from "./theme-css.util.ts";

export interface BrandBuildResult {
  /** Generated file name → content. Empty when `ok` is false. */
  files: Record<string, string>;
  findings: Finding[];
  /** False when any finding is an error. */
  // eslint-disable-next-line @typescript-eslint/naming-convention -- spec #1 names this field, after `Response.ok`.
  ok: boolean;
}

/** Every generated file and the function that writes its content. */
const GENERATORS: Record<string, (designSystem: DesignSystemState) => string> =
  {
    "theme.css": generateThemeCss,
    "shadcn.css": generateShadcnCss,
    "tokens.json": generateTokensJson,
    "tokens.ts": generateTokensTs,
    "components.ts": generateComponentsTs,
    "motion.ts": generateMotionTs,
  };

/** Turns the text of a DESIGN.md into the generated brand files. */
export const buildBrand = (designMd: string): BrandBuildResult => {
  const report = lint(designMd);
  const parseError = findParseError(report);
  // A file that cannot be parsed lacks every token: only say why.
  const findings = parseError
    ? [parseError]
    : [
        ...report.findings.filter(
          (finding) => !isDroppedMotionWarning(finding),
        ),
        ...findMissingShadcnTokens(report.designSystem),
        ...findMissingTailwindTypes(report.designSystem),
        ...findUnconvertibleSizes(report.designSystem),
        ...readMotionTokens(report.designSystem).findings,
      ];

  if (findings.some((finding) => finding.severity === "error")) {
    return { files: {}, findings, ok: false };
  }

  const files = Object.fromEntries(
    Object.entries(GENERATORS).map(([name, generate]) => [
      name,
      generate(report.designSystem),
    ]),
  );

  return { files, findings, ok: true };
};
