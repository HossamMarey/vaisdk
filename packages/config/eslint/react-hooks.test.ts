import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const ORDER = "react-hooks/rules-of-hooks";
const DEPENDENCIES = "react-hooks/exhaustive-deps";

const COMPONENT_FILE = "apps/web/modules/chat/components/message-card.tsx";

/** A component that returns early, then calls a hook. */
const HOOK_AFTER_RETURN = `
import { useState } from "react";

export const MessageCard = ({ text }: { text: string }) => {
  if (!text) {
    return null;
  }
  const [isOpen] = useState(false);

  return <p hidden={isOpen}>{text}</p>;
};
`;

/** Only the hooks rules' findings. */
const findings = async (filePath: string, source: string) => {
  const ruleIds = await lintSource(filePath, source);

  return ruleIds.filter((ruleId) => ruleId.startsWith("react-hooks/"));
};

describe("React's hooks rules", () => {
  it.each([
    COMPONENT_FILE,
    "apps/web/common/components/features/copy-button.tsx",
    "packages/markdown/src/react/components/markdown-block.tsx",
  ])("rejects a hook after an early return in %s", async (filePath) => {
    expect(await findings(filePath, HOOK_AFTER_RETURN)).toEqual([ORDER]);
  });

  it("rejects a hook inside a condition", async () => {
    const source = `
import { useState } from "react";

export const useOpen = (canOpen: boolean): boolean =>
  canOpen ? useState(false)[0] : false;
`;

    expect(await findings(COMPONENT_FILE, source)).toEqual([ORDER]);
  });

  it("rejects an effect that leaves out what it reads", async () => {
    const source = `
import { useEffect } from "react";

export const Title = ({ text }: { text: string }) => {
  useEffect(() => {
    document.title = text;
  }, []);

  return null;
};
`;

    expect(await findings(COMPONENT_FILE, source)).toEqual([DEPENDENCIES]);
  });

  it("accepts hooks called before every return", async () => {
    const source = `
import { useState } from "react";

export const MessageCard = ({ text }: { text: string }) => {
  const [isOpen] = useState(false);

  return text ? <p hidden={isOpen}>{text}</p> : null;
};
`;

    expect(await findings(COMPONENT_FILE, source)).toEqual([]);
  });

  it("leaves a Playwright fixture's `use` alone", async () => {
    const source = `
import { test as base } from "@playwright/test";

export const test = base.extend<{ name: string }>({
  name: async ({}, use) => {
    await use("Sahm");
  },
});
`;

    expect(await findings("apps/web/e2e/fixtures.ts", source)).toEqual([]);
  });
});
