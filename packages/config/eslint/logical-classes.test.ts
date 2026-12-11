import { describe, expect, it } from "vitest";

import { lintMessages, lintSource } from "./lint-source";

const RULE = "rtl/logical-classes";

const FEATURE_FILE = "apps/web/modules/chat/components/message-card.tsx";
const UI_FILE = "apps/web/common/components/ui/dialog.tsx";

const withClass = (className: string) =>
  `export const Box = () => <div className="${className}" />;\n`;

/** Only this rule's findings. */
const findings = async (filePath: string, source: string) => {
  const ruleIds = await lintSource(filePath, source);
  return ruleIds.filter((ruleId) => ruleId === RULE);
};

const messageFor = async (filePath: string, source: string) => {
  const messages = await lintMessages(filePath, source);
  return messages.find((message) => message.ruleId === RULE)?.message;
};

/** Each physical class beside the logical one that replaces it. */
const PHYSICAL: [string, string][] = [
  ["ml-2", "ms-2"],
  ["mr-2", "me-2"],
  ["pl-4", "ps-4"],
  ["pr-4", "pe-4"],
  ["left-0", "start-0"],
  ["right-0", "end-0"],
  ["text-left", "text-start"],
  ["text-right", "text-end"],
  ["border-l", "border-s"],
  ["border-r-2", "border-e-2"],
  ["rounded-l-md", "rounded-s-md"],
  ["rounded-r", "rounded-e"],
  ["rounded-tl-lg", "rounded-ss-lg"],
  ["rounded-tr-lg", "rounded-se-lg"],
  ["rounded-bl-lg", "rounded-es-lg"],
  ["rounded-br-lg", "rounded-ee-lg"],
  ["scroll-ml-2", "scroll-ms-2"],
  ["scroll-mr-2", "scroll-me-2"],
  ["scroll-pl-2", "scroll-ps-2"],
  ["scroll-pr-2", "scroll-pe-2"],
  ["float-left", "float-start"],
  ["float-right", "float-end"],
  ["clear-left", "clear-start"],
  ["clear-right", "clear-end"],
];

describe("physical direction classes in the web app", () => {
  it.each(PHYSICAL)(
    "rejects `%s` and names `%s`",
    async (physical, logical) => {
      const source = withClass(physical);

      expect(await findings(FEATURE_FILE, source)).toEqual([RULE]);
      expect(await messageFor(FEATURE_FILE, source)).toContain(
        `\`${logical}\``,
      );
    },
  );

  it.each(["md:ml-2", "hover:pl-4", "md:hover:text-left", "dark:rtl:right-0"])(
    "rejects it behind a prefix: %s",
    async (className) => {
      expect(await findings(FEATURE_FILE, withClass(className))).toEqual([
        RULE,
      ]);
    },
  );

  it.each(["-ml-2", "!pr-4", "pl-4!", "ml-auto", "left-1/2", "pl-[3px]"])(
    "rejects a negative, important or valued one: %s",
    async (className) => {
      expect(await findings(FEATURE_FILE, withClass(className))).toEqual([
        RULE,
      ]);
    },
  );

  it("keeps the prefix and the sign in the suggestion", async () => {
    expect(await messageFor(FEATURE_FILE, withClass("md:-ml-2"))).toContain(
      "`md:-ms-2`",
    );
  });

  it("finds one among other classes, in a call or a template", async () => {
    const source =
      'export const cls = (on: boolean) => cn("flex gap-2", on && "pl-2", `p-2 ${on} mr-1`);\n';

    expect(await findings(FEATURE_FILE, source)).toEqual([RULE, RULE]);
  });

  it("rejects one in a route and in shared code", async () => {
    expect(
      await findings("apps/web/app/[locale]/chat/page.tsx", withClass("ml-2")),
    ).toEqual([RULE]);
    expect(
      await findings(
        "apps/web/common/components/features/copy-button.tsx",
        withClass("ml-2"),
      ),
    ).toEqual([RULE]);
  });
});

describe("logical and unrelated classes", () => {
  it.each([
    "ms-2 me-2 ps-4 pe-4 start-0 end-0 text-start text-end",
    "border-s border-e-2 rounded-s-md rounded-ee-lg float-start clear-end",
    "scroll-ms-2 scroll-pe-2 rtl:-scale-x-100",
    "rounded-lg border-lime-500 text-lg text-center placeholder:text-muted",
    "ml pr leftover-x",
    "mt-2 mb-2 px-2 py-2 inset-0 top-0 bottom-0 pt-2 pb-2",
  ])("accepts `%s`", async (className) => {
    expect(await findings(FEATURE_FILE, withClass(className))).toEqual([]);
  });

  it("accepts an LTR island that says why", async () => {
    const source = `export const Box = () => (
  // eslint-disable-next-line rtl/logical-classes -- code is always left to right
  <div className="text-left" />
);\n`;

    expect(await findings(FEATURE_FILE, source)).toEqual([]);
  });
});

describe("where physical classes are allowed", () => {
  it.each([
    "apps/web/modules/chat/components/message-card.test.tsx",
    "apps/web/e2e/chat.e2e.ts",
    "apps/web/vitest.setup.ts",
  ])("accepts them in a test: %s", async (filePath) => {
    expect(await findings(filePath, withClass("ml-2"))).toEqual([]);
  });

  it("does not apply to the mobile app", async () => {
    expect(
      await findings(
        "apps/mobile/src/modules/chat/screen.tsx",
        withClass("ml-2"),
      ),
    ).toEqual([]);
  });

  it("rejects a plain one in a shadcn copy", async () => {
    expect(await findings(UI_FILE, withClass("ml-2"))).toEqual([RULE]);
  });
});
