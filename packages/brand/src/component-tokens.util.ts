import type {
  DesignSystemState,
  ResolvedValue,
} from "@google/design.md/linter";

import { toNativeTypography, toPixels } from "./native-values.util.ts";
import { toTsModule } from "./ts-module.util.ts";

/** A resolved value in the same form as the React Native tokens. */
const toComponentValue = (value: ResolvedValue) => {
  if (typeof value !== "object") return value;

  switch (value.type) {
    case "color":
      return value.hex.toLowerCase();
    case "dimension":
      // A size such as `100%` has no pixel value, and both platforms read it as is.
      return toPixels(value) ?? `${value.value}${value.unit}`;
    case "typography":
      return toNativeTypography(value);
  }
};

/**
 * `components.ts`: the component Brand tokens with every `{group.token}`
 * reference replaced by its value, for `cva()` variants and StyleSheets.
 */
export const generateComponentsTs = (designSystem: DesignSystemState): string =>
  toTsModule(
    "components",
    "Components",
    Object.fromEntries(
      [...designSystem.components].map(([name, { properties }]) => [
        name,
        Object.fromEntries(
          [...properties].map(([property, value]) => [
            property,
            toComponentValue(value),
          ]),
        ),
      ]),
    ),
  );
