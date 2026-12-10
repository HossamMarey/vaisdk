import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const PUBLIC_API = "modules/public-api";
const DIRECTION = "modules/dependency-direction";

const lintImport = (filePath: string, specifier: string) =>
  lintSource(filePath, `import "${specifier}";\n`);

const ROUTE_FILE = "apps/web/app/[locale]/chat/page.tsx";
const CHAT_FILE = "apps/web/modules/chat/components/chat-screen.tsx";

describe("a Module's Public API", () => {
  it.each([
    "@/modules/chat/hooks/use-follow-scroll",
    "@/modules/chat/components/chat-screen",
    "@/modules/chat/constants/chat.const",
  ])("rejects a route importing %s", async (specifier) => {
    expect(await lintImport(ROUTE_FILE, specifier)).toEqual([PUBLIC_API]);
  });

  it.each(["@/modules/chat", "@/modules/chat/index"])(
    "accepts a route importing %s",
    async (specifier) => {
      expect(await lintImport(ROUTE_FILE, specifier)).toEqual([]);
    },
  );
});

describe("one Module importing another", () => {
  it.each([
    "@/modules/ai-settings/store/ai-settings-store",
    "../../ai-settings/store/ai-settings-store",
    "../../../modules/ai-settings/store/ai-settings-store",
  ])("rejects its internals as %s", async (specifier) => {
    expect(await lintImport(CHAT_FILE, specifier)).toEqual([PUBLIC_API]);
  });

  it.each(["@/modules/ai-settings", "../../ai-settings"])(
    "accepts its Public API as %s",
    async (specifier) => {
      expect(await lintImport(CHAT_FILE, specifier)).toEqual([]);
    },
  );

  it.each([
    "./message-list",
    "../hooks/use-follow-scroll",
    "@/modules/chat/hooks/use-follow-scroll",
  ])("leaves a Module's own files alone: %s", async (specifier) => {
    expect(await lintImport(CHAT_FILE, specifier)).toEqual([]);
  });

  it("rejects a route reaching internals by a relative path", async () => {
    expect(
      await lintImport(
        ROUTE_FILE,
        "../../../modules/chat/components/chat-screen",
      ),
    ).toEqual([PUBLIC_API]);
  });
});

describe("every way of importing", () => {
  const INTERNALS = "@/modules/ai-settings/store/ai-settings-store";

  it.each([
    `export * from "${INTERNALS}";`,
    `export { useAiSettings } from "${INTERNALS}";`,
    `export const load = () => import("${INTERNALS}");`,
    `export type Settings = import("${INTERNALS}").Settings;`,
  ])("is checked: `%s`", async (source) => {
    expect(await lintSource(CHAT_FILE, source)).toEqual([PUBLIC_API]);
  });
});

describe("dependency direction: app/ → modules/ → common/ → packages/*", () => {
  const COMMON_FILE = "apps/web/common/utils/cn.util.ts";
  const PACKAGE_FILE = "packages/shared/src/index.ts";

  it.each([
    [ROUTE_FILE, "@/modules/chat"],
    [ROUTE_FILE, "@/common/utils/cn.util"],
    [ROUTE_FILE, "@sahm/shared"],
    [CHAT_FILE, "@/common/utils/cn.util"],
    [CHAT_FILE, "../../../common/utils/cn.util"],
    [CHAT_FILE, "@/config/locales.const"],
    [CHAT_FILE, "@sahm/shared"],
    [COMMON_FILE, "@/common/utils/is-locale.util"],
    [COMMON_FILE, "@/config/locales.const"],
    [COMMON_FILE, "@sahm/shared"],
    [PACKAGE_FILE, "@sahm/i18n"],
    [PACKAGE_FILE, "./detect-dir.util"],
  ])("lets %s import %s", async (filePath, specifier) => {
    expect(await lintImport(filePath, specifier)).toEqual([]);
  });

  it.each([
    [COMMON_FILE, "@/modules/chat"],
    [COMMON_FILE, "../../modules/chat"],
    [COMMON_FILE, "@/app/[locale]/layout"],
    ["apps/web/config/locales.const.ts", "@/modules/chat"],
    ["apps/web/services/http.service.ts", "@/modules/chat"],
    ["apps/web/lib/shiki.lib.ts", "@/modules/chat"],
    [CHAT_FILE, "@/app/[locale]/layout"],
    [CHAT_FILE, "../../../app/[locale]/layout"],
    [PACKAGE_FILE, "@/common/utils/cn.util"],
    [PACKAGE_FILE, "../../../apps/web/common/utils/cn.util"],
    [PACKAGE_FILE, "@sahm/web"],
  ])("stops %s importing %s", async (filePath, specifier) => {
    expect(await lintImport(filePath, specifier)).toEqual([DIRECTION]);
  });

  it("applies to the mobile app's src/ layout too", async () => {
    expect(
      await lintImport(
        "apps/mobile/src/common/utils/cn.util.ts",
        "@/modules/chat",
      ),
    ).toEqual([DIRECTION]);
  });
});
