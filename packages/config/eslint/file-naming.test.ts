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
