import { describe, expect, it } from "vitest";

import { lintMessages, lintSource } from "./lint-source";

const RULE = "ui/shadcn-only";

const FEATURE_FILE = "apps/web/modules/chat/components/message-card.tsx";
const ROUTE_FILE = "apps/web/app/[locale]/chat/page.tsx";
const UI_FILE = "apps/web/common/components/ui/button.tsx";

const element = (tag: string) => `export const Control = () => <${tag} />;\n`;

/** Only this rule's findings. */
const findings = async (filePath: string, source: string) => {
  const ruleIds = await lintSource(filePath, source);
  return ruleIds.filter((ruleId) => ruleId === RULE);
};

const messageFor = async (filePath: string, source: string) => {
  const messages = await lintMessages(filePath, source);
  return messages.find((message) => message.ruleId === RULE)?.message;
};

describe("plain controls outside the shared UI folder", () => {
  it.each(["button", "input", "textarea", "select", "label", "table"])(
    "rejects <%s> in a feature",
    async (tag) => {
      expect(await findings(FEATURE_FILE, element(tag))).toEqual([RULE]);
    },
  );

  it("rejects one in a route", async () => {
    expect(await findings(ROUTE_FILE, element("button"))).toEqual([RULE]);
  });

  it("rejects one with children and props", async () => {
    const source =
      'export const Go = () => <button type="button" onClick={() => {}}>Go</button>;\n';

    expect(await findings(FEATURE_FILE, source)).toEqual([RULE]);
  });

  it("rejects one in shared code outside the UI folder", async () => {
    expect(
      await findings(
        "apps/web/common/components/features/copy-button.tsx",
        element("button"),
      ),
    ).toEqual([RULE]);
  });

  it.each([
    ["button", "`Button` from `@/common/components/ui/button`"],
    ["input", "`Input`"],
    ["textarea", "`Textarea`"],
    ["select", "`NativeSelect`"],
    ["label", "`Label`"],
    ["table", "`Table`"],
  ])("names what to use instead of <%s>", async (tag, component) => {
    expect(await messageFor(FEATURE_FILE, element(tag))).toContain(component);
  });

  it("matches whole element names, not parts of them", async () => {
    const source =
      "export const Parts = () => <><ButtonGroup /><label-like /><a /><div /></>;\n";

    expect(await findings(FEATURE_FILE, source)).toEqual([]);
  });

  it("leaves a component named like a control alone", async () => {
    const source =
      'import { Button } from "@/common/components/ui/button";\nexport const Go = () => <Button>Go</Button>;\n';

    expect(await findings(FEATURE_FILE, source)).toEqual([]);
  });

  it("leaves a member such as <Form.button> alone", async () => {
    expect(await findings(FEATURE_FILE, element("Form.button"))).toEqual([]);
  });
});

describe("where plain controls are allowed", () => {
  it("accepts them in the shared UI folder", async () => {
    expect(await findings(UI_FILE, element("button"))).toEqual([]);
  });

  it.each([
    "apps/web/modules/chat/components/message-card.test.tsx",
    "apps/web/e2e/chat.e2e.ts",
    "apps/web/vitest.setup.ts",
  ])("accepts them in a test: %s", async (filePath) => {
    expect(await findings(filePath, element("button"))).toEqual([]);
  });

  it("does not apply to the mobile app", async () => {
    expect(
      await findings(
        "apps/mobile/src/modules/chat/screen.tsx",
        element("button"),
      ),
    ).toEqual([]);
  });
});

describe("Radix imports outside the shared UI folder", () => {
  it.each([
    'import { Popover } from "radix-ui";',
    'import * as Popover from "@radix-ui/react-popover";',
    'import { Slot } from "@radix-ui/react-slot";',
    'export { Dialog } from "radix-ui";',
    'export * from "@radix-ui/react-tabs";',
    'export const load = () => import("radix-ui");',
  ])("rejects `%s` in a feature", async (source) => {
    expect(await findings(FEATURE_FILE, `${source}\n`)).toEqual([RULE]);
  });

  it("points at the shared UI folder", async () => {
    expect(
      await messageFor(FEATURE_FILE, 'import { Popover } from "radix-ui";\n'),
    ).toContain("@/common/components/ui");
  });

  it("accepts a Radix import in the shared UI folder", async () => {
    expect(
      await findings(UI_FILE, 'import { Slot } from "radix-ui";\n'),
    ).toEqual([]);
  });

  it("accepts a Radix import in a test", async () => {
    expect(
      await findings(
        "apps/web/app/[locale]/layout.test.tsx",
        'import { Tooltip } from "radix-ui";\n',
      ),
    ).toEqual([]);
  });

  it("leaves other packages alone", async () => {
    expect(
      await findings(FEATURE_FILE, 'import { clsx } from "clsx";\n'),
    ).toEqual([]);
  });
});
