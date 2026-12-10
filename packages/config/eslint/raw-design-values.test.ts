import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const RULE = "sahm/no-raw-design-values";

const APP_FILE = "apps/web/modules/chat/components/message-card.tsx";

const string = (value: string) => `export const value = "${value}";\n`;

/** Only this rule's findings. */
const findings = async (source: string, filePath = APP_FILE) => {
  const ruleIds = await lintSource(filePath, source);
  return ruleIds.filter((ruleId) => ruleId === RULE);
};

describe("raw design values in apps", () => {
  it.each(["#fff", "#ffff", "#1a2B3c", "#1a2b3c80", "1px solid #000"])(
    "rejects the hex color in %s",
    async (value) => {
      expect(await findings(string(value))).toEqual([RULE]);
    },
  );

  it.each([
    "rgb(255 255 255)",
    "rgba(0, 0, 0, 0.5)",
    "hsl(210 40% 98%)",
    "hsla(210, 40%, 98%, 0.5)",
    "oklch(0.5 0.17 252)",
    "0 1px 2px OKLCH(0 0 0 / 10%)",
  ])("rejects the color function in %s", async (value) => {
    expect(await findings(string(value))).toEqual([RULE]);
  });

  it.each([
    ["a hex color", "`1px solid #fff`"],
    ["a color function with interpolated channels", "`rgb(${r} 0 0)`"],
    ["a hex color after an interpolation", "`${width} solid #000`"],
  ])("rejects %s in a template literal", async (_, template) => {
    const source = `export const border = (r: number, width: string) => ${template};\n`;

    expect(await findings(source)).toEqual([RULE]);
  });

  it("rejects a color in a JSX attribute", async () => {
    const source = 'export const Dot = () => <circle fill="#fff" />;\n';

    expect(await findings(source)).toEqual([RULE]);
  });

  it.each([
    "/docs#add",
    "/#faq",
    "#dead-end",
    "#section",
    "&#8226;",
    "toRgb(value)",
    "color-mix(in oklch, var(--primary), transparent)",
  ])("accepts %s, which is not a color", async (value) => {
    expect(await findings(string(value))).toEqual([]);
  });
});

describe("raw design values outside apps", () => {
  it.each(["#fff", "rgb(0 0 0)", "hsl(0 0% 0%)", "oklch(0 0 0)"])(
    "accepts %s in a package",
    async (value) => {
      const filePath = "packages/shared/src/utils/theme.util.ts";

      expect(await findings(string(value), filePath)).toEqual([]);
    },
  );

  it("leaves the generated brand output alone", async () => {
    const filePath = "packages/brand/dist/react-native-tokens.ts";

    expect(await findings(string("#fff"), filePath)).toEqual([]);
  });
});
