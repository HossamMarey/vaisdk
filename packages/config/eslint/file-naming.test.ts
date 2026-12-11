import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const FILE_NAME = "check-file/filename-naming-convention";
const FOLDER_NAME = "check-file/folder-naming-convention";

describe("kebab-case file names", () => {
  it.each([
    "apps/web/modules/chat/components/MessageCard.tsx",
    "apps/web/modules/chat/components/messageCard.tsx",
    "apps/web/modules/chat/components/message_card.tsx",
    "apps/web/modules/chat/components/MessageCard.test.tsx",
    "packages/shared/src/DetectDir.ts",
  ])("rejects %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([FILE_NAME]);
  });

  it.each([
    "apps/web/modules/chat/components/message-card.tsx",
    "apps/web/modules/chat/components/message-card.test.tsx",
    "apps/web/modules/chat/index.ts",
    "apps/web/next.config.ts",
    "vitest.config.ts",
    "eslint.config.js",
  ])("accepts %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });
});

describe("kebab-case folder names", () => {
  it.each([
    "apps/web/modules/aiSettings/index.ts",
    "apps/web/modules/ai_settings/index.ts",
    "apps/web/common/Components/message-card.tsx",
    "packages/shared/src/scriptedAnswers/index.ts",
    "apps/web/app/[locale]/BrandGuide/page.tsx",
  ])("rejects %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([FOLDER_NAME]);
  });

  it.each([
    "apps/web/modules/ai-settings/index.ts",
    "packages/shared/src/scripted-answers/index.ts",
  ])("accepts %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });
});

describe("Next.js reserved names", () => {
  it.each([
    "apps/web/app/[locale]/page.tsx",
    "apps/web/app/[locale]/layout.tsx",
    "apps/web/app/[locale]/loading.tsx",
    "apps/web/app/[locale]/error.tsx",
    "apps/web/app/[locale]/not-found.tsx",
    "apps/web/app/api/chat/route.ts",
    "apps/web/app/[locale]/chat/[id]/page.tsx",
    "apps/web/app/[locale]/docs/[...slug]/page.tsx",
    "apps/web/app/[locale]/docs/[[...slug]]/page.tsx",
    "apps/web/app/[locale]/(marketing)/page.tsx",
    "apps/web/app/[locale]/@modal/default.tsx",
    "apps/web/app/[locale]/_components/site-header.tsx",
  ])("accepts %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });
});

describe("the file name each kind of folder expects", () => {
  it.each([
    "apps/web/modules/chat/hooks/follow-scroll.ts",
    "apps/web/common/hooks/media-query.ts",
    "apps/web/modules/chat/services/chat-stream.ts",
    "apps/web/services/http.ts",
    "apps/web/modules/chat/queries/conversations.ts",
    "apps/web/modules/chat/queries/use-conversations.ts",
    "apps/web/modules/chat/store/chat.ts",
    "apps/web/modules/chat/types/chat.ts",
    "apps/web/modules/chat/constants/chat.ts",
    "apps/web/common/utils/format-number.ts",
    "packages/shared/src/schemas/chart-spec.ts",
    "apps/web/common/components/providers/theme.tsx",
    "apps/web/config/env.ts",
    "apps/web/lib/shiki.ts",
  ])("rejects %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([FILE_NAME]);
  });

  it.each([
    "apps/web/modules/chat/hooks/use-follow-scroll.ts",
    "apps/web/modules/chat/hooks/use-follow-scroll.test.ts",
    "apps/web/common/hooks/use-media-query.ts",
    "apps/web/modules/chat/services/chat-stream.service.ts",
    "apps/web/modules/chat/services/chat-stream.service.test.ts",
    "apps/web/modules/chat/services/chat-message.interface.ts",
    "apps/web/services/http.service.ts",
    "apps/web/modules/chat/queries/use-conversations-query.ts",
    "apps/web/modules/chat/queries/use-delete-conversation-mutation.ts",
    "apps/web/modules/chat/queries/chat-keys.ts",
    "apps/web/modules/chat/store/chat-store.ts",
    "apps/web/modules/chat/store/chat-store-provider.tsx",
    "apps/web/common/store/ui-store.ts",
    "apps/web/modules/chat/types/chat.types.ts",
    "apps/web/modules/chat/types/tool-call-status.enum.ts",
    "apps/web/modules/chat/constants/chat.const.ts",
    "apps/web/common/utils/format-number.util.ts",
    "packages/shared/src/schemas/chart-spec.schema.ts",
    "apps/web/common/components/providers/theme-provider.tsx",
    "apps/web/common/components/providers/theme-context.tsx",
    "apps/web/config/env.config.ts",
    "apps/web/config/app-routes.const.ts",
    "apps/web/lib/shiki.lib.ts",
    // A folder named `config` that is a workspace package, not an app's config/.
    "packages/config/eslint/file-naming.js",
  ])("accepts %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });

  it.each([
    "apps/web/app/[locale]/services/page.tsx",
    "apps/web/app/[locale]/hooks/layout.tsx",
    "apps/web/app/api/config/route.ts",
  ])("leaves the route file %s alone", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });
});

describe("misspelled suffixes", () => {
  it.each([
    "apps/web/modules/chat/chat-stream-service.ts",
    "apps/web/modules/chat/chat-stream.services.ts",
    "apps/web/modules/chat/follow-scroll.hook.ts",
    "apps/web/modules/chat/chat.store.ts",
    "packages/shared/src/chart-spec-schema.ts",
    "packages/shared/src/chart-spec.schemas.ts",
    "packages/shared/src/tool-call.type.ts",
    "packages/shared/src/chat-message.interfaces.ts",
    "packages/shared/src/chat.constants.ts",
    "packages/shared/src/tool-call-status.enums.ts",
    "packages/shared/src/detect-dir.utils.ts",
    "packages/shared/src/detect-dir.spec.ts",
  ])("rejects %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([
      "check-file/filename-blocklist",
    ]);
  });

  it("accepts a component whose name happens to end in -service", async () => {
    expect(
      await lintSource(
        "apps/web/modules/legal/components/terms-of-service.tsx",
      ),
    ).toEqual([]);
  });
});

describe("shadcn's copies in the shared UI folder", () => {
  it.each([
    "apps/web/common/components/ui/useSidebar.tsx",
    "apps/web/common/components/ui/hooks/sidebar.ts",
  ])("keep shadcn's file name in %s", async (filePath) => {
    expect(await lintSource(filePath)).toEqual([]);
  });
});
