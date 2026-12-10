import {
  type DesignSystemState,
  DtcgEmitterHandler,
} from "@google/design.md/linter";

import { GENERATED_NOTICE } from "./generated-header.const.ts";

/** The design.md `dtcg` export: the tokens in the W3C design tokens format. */
export const exportDtcg = (designSystem: DesignSystemState) => {
  const result = new DtcgEmitterHandler().execute(designSystem);

  if (!result.success) {
    throw new Error(`DTCG export failed: ${result.error.message}`);
  }

  return result.data;
};

/**
 * `tokens.json`. JSON has no comments, so the generated notice opens the root
 * `$description`, ahead of the brand's own.
 */
export const generateTokensJson = (designSystem: DesignSystemState): string => {
  const { $description, ...tokens } = exportDtcg(designSystem);
  const description = [GENERATED_NOTICE, $description]
    .filter(Boolean)
    .join(". ");

  return `${JSON.stringify({ $description: description, ...tokens }, null, 2)}\n`;
};
