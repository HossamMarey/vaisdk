import {
  type DesignSystemState,
  serializeTailwindV4,
  TailwindV4EmitterHandler,
} from "@google/design.md/linter";

import { GENERATED_HEADER } from "./generated-header.const.ts";

/** The design.md `css-tailwind` export: a Tailwind v4 `@theme` block. */
export const generateThemeCss = (designSystem: DesignSystemState): string => {
  const result = new TailwindV4EmitterHandler().execute(designSystem);

  if (!result.success) {
    throw new Error(`Tailwind theme export failed: ${result.error.message}`);
  }

  return `${GENERATED_HEADER}\n${serializeTailwindV4(result.data.theme)}`;
};
