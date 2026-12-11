import { describe, expect, it } from "vitest";

import { components } from "@sahm/brand/components";
import { tokens } from "@sahm/brand/tokens";

import {
  buildColorGroups,
  buildComponentGroups,
  buildRadiusEntries,
  buildSpacingEntries,
  buildTypographyPairs,
  resolveComponentTypography,
} from "./brand-tokens.util";

describe("brand-tokens.util", () => {
  it("groups every light color token with its dark sibling and computes contrast", () => {
    const groups = buildColorGroups(tokens.colors);
    const entries = groups.flatMap((group) => group.items);

    const lightKeys = Object.keys(tokens.colors).filter(
      (key) => !key.endsWith("-dark"),
    );
    expect(entries.map((entry) => entry.name).sort()).toEqual(
      [...lightKeys].sort(),
    );

    const primary = entries.find((entry) => entry.name === "primary");
    expect(primary?.pairedTokenName).toBe("on-primary");
    expect(primary?.darkHex).toBe(tokens.colors["primary-dark"]);
    expect(primary?.lightContrast).toBeGreaterThanOrEqual(4.5);
    expect(primary?.darkContrast).toBeGreaterThanOrEqual(4.5);

    const lightOnlyGroups = buildColorGroups({
      ...tokens.colors,
      "light-only": tokens.colors["surface-muted"],
      "on-light-only": tokens.colors["on-surface"],
    });
    const lightOnly = lightOnlyGroups
      .flatMap((group) => group.items)
      .find((entry) => entry.name === "light-only");
    expect(lightOnly?.darkHex).toBeNull();
    expect(lightOnly?.pairedTokenName).toBe("on-light-only");
    expect(lightOnly?.lightContrast).toBeGreaterThanOrEqual(4.5);

    const border = entries.find((entry) => entry.name === "border");
    expect(border?.isBorderToken).toBe(true);
    expect(border?.lightLabelHex).toBe(tokens.colors["on-surface"]);
    expect(border?.darkLabelHex).toBe(tokens.colors["on-surface-dark"]);
  });

  it("pairs every Latin typography token with its Arabic sibling and keeps code separate", () => {
    const pairs = buildTypographyPairs(tokens.typography);
    const totalSpecs = pairs.reduce(
      (sum, pair) => sum + (pair.latinSpec ? 1 : 0) + (pair.arabicSpec ? 1 : 0),
      0,
    );

    expect(totalSpecs).toBe(Object.keys(tokens.typography).length);

    const display = pairs.find((pair) => pair.baseName === "display");
    expect(display?.arabicName).toBe("display-ar");
    expect(display?.isMonospace).toBe(false);

    const code = pairs.find((pair) => pair.baseName === "code");
    expect(code?.isMonospace).toBe(true);
    expect(code?.arabicName).toBeNull();
  });

  it("splits spacing scale steps from layout dimensions and preserves all radii", () => {
    const spacing = buildSpacingEntries(tokens.spacing);
    expect(spacing).toHaveLength(Object.keys(tokens.spacing).length);
    expect(
      spacing.find((entry) => entry.name === "md")?.isLayoutDimension,
    ).toBe(false);
    expect(
      spacing.find((entry) => entry.name === "message-max-width")
        ?.isLayoutDimension,
    ).toBe(true);

    const radii = buildRadiusEntries(tokens.rounded);
    expect(radii).toHaveLength(Object.keys(tokens.rounded).length);
    expect(radii.find((entry) => entry.name === "full")?.isPill).toBe(true);
  });

  it("groups component state variants under their base component without dropping any token", () => {
    const groups = buildComponentGroups(components);
    const totalTokens = groups.reduce(
      (sum, group) => sum + 1 + group.states.length,
      0,
    );

    expect(totalTokens).toBe(Object.keys(components).length);

    const primaryButton = groups.find(
      (group) => group.baseName === "button-primary",
    );
    expect(primaryButton?.states.map((state) => state.stateKey)).toEqual([
      "hover",
      "pressed",
    ]);

    const popoverMenu = groups.find(
      (group) => group.baseName === "popover-menu",
    );
    expect(popoverMenu?.states.map((state) => state.stateKey)).toEqual([
      "active",
    ]);

    const extended = buildComponentGroups({
      ...components,
      "button-ghost-hover": { backgroundColor: tokens.colors["surface-muted"] },
      "composer-focus": { backgroundColor: tokens.colors["surface-elevated"] },
    });
    expect(
      extended
        .find((group) => group.baseName === "button-ghost")
        ?.states.map((state) => state.stateKey),
    ).toEqual(["hover"]);
    expect(
      extended
        .find((group) => group.baseName === "composer")
        ?.states.map((state) => state.stateKey),
    ).toEqual(["focus"]);
  });

  it("resolves Arabic typography tokens with zero letter-spacing under RTL", () => {
    const latinLabel = components["button-primary"].typography;
    expect(
      resolveComponentTypography(latinLabel, "en", tokens.typography),
    ).toEqual(latinLabel);

    const arabicLabel = resolveComponentTypography(
      latinLabel,
      "ar",
      tokens.typography,
    );
    expect(arabicLabel?.fontFamily).toBe(
      tokens.typography["label-ar"].fontFamily,
    );
    expect(arabicLabel?.fontSize).toBe(tokens.typography["label-ar"].fontSize);
    expect(arabicLabel?.letterSpacing).toBe(0);

    const codeSpec = components["code-block"].typography;
    expect(
      resolveComponentTypography(codeSpec, "ar", tokens.typography, true),
    ).toEqual(codeSpec);
  });
});
