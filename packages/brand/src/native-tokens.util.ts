import type {
  DesignSystemState,
  ResolvedTypography,
} from "@google/design.md/linter";

import { exportDtcg } from "./dtcg-json.util.ts";
import { readMotionTokens } from "./motion-tokens.util.ts";
import { toNativeTypography, toPixels } from "./native-values.util.ts";
import { toTsModule } from "./ts-module.util.ts";

type Dimension = { value: number; unit: string };

/** The parts of the DTCG export the React Native tokens are built from. */
interface DtcgExport {
  color?: object;
  spacing?: object;
  rounded?: object;
  typography?: object;
}

/** A DTCG group's tokens as `[name, $value]`, without the group's own `$type`. */
const tokensOf = <Value>(group: object = {}): [string, Value][] =>
  Object.entries(group)
    .filter(([name]) => !name.startsWith("$"))
    .map(([name, token]) => [name, (token as { $value: Value }).$value]);

const mapTokens = <Value, Result>(
  group: object | undefined,
  convert: (value: Value, name: string) => Result,
) =>
  Object.fromEntries(
    tokensOf<Value>(group).map(([name, value]) => [name, convert(value, name)]),
  );

/**
 * `tokens.ts`: the DTCG export with hex colors and pixel numbers, since React
 * Native reads neither `oklch()` nor `rem`, and the Motion tokens in
 * milliseconds.
 */
export const generateTokensTs = (designSystem: DesignSystemState): string => {
  const dtcg: DtcgExport = exportDtcg(designSystem);
  const pixels = (size: Dimension) => toPixels(size);

  return toTsModule("tokens", "Tokens", {
    colors: mapTokens(dtcg.color, ({ hex }: { hex: string }) => hex),
    spacing: mapTokens(dtcg.spacing, pixels),
    rounded: mapTokens(dtcg.rounded, pixels),
    motion: readMotionTokens(designSystem).tokens,
    typography: mapTokens(
      dtcg.typography,
      (value: ResolvedTypography, name) => {
        // The export drops the unit of a line height, so take that one from the model.
        const lineHeight = designSystem.typography.get(name)?.lineHeight;

        return toNativeTypography(
          lineHeight ? { ...value, lineHeight } : value,
        );
      },
    ),
  });
};
