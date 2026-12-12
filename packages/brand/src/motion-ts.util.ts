import type { DesignSystemState } from "@google/design.md/linter";

import { readMotionTokens } from "./motion-tokens.util.ts";
import { toTsModule } from "./ts-module.util.ts";

const MS_PER_SECOND = 1000;

/**
 * `motion.ts`: the Motion tokens as the `motion` library takes them, so seconds
 * and springs ready to be a `transition`.
 */
export const generateMotionTs = (designSystem: DesignSystemState): string => {
  const { durations, easings, springs } = readMotionTokens(designSystem).tokens;

  return toTsModule("motionTokens", "MotionTokens", {
    durations: Object.fromEntries(
      Object.entries(durations).map(([name, milliseconds]) => [
        name,
        milliseconds / MS_PER_SECOND,
      ]),
    ),
    easings,
    springs: Object.fromEntries(
      Object.entries(springs).map(([name, spring]) => [
        name,
        { type: "spring", ...spring },
      ]),
    ),
  });
};
