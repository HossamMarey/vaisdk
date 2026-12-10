import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const FILE = "apps/web/modules/chat/services/chat-stream.service.ts";

const NODE = 'import "node:path";';
const EXTERNAL = 'import { z } from "zod";';
const WORKSPACE = 'import { APP_NAME } from "@sahm/i18n";';
const ALIAS = 'import { cn } from "@/common/utils/cn.util";';
const PARENT = 'import { CHAT } from "../constants/chat.const";';
const SIBLING = 'import { other } from "./other.service";';

const USE = "export const used = [z, APP_NAME, cn, CHAT, other];";

/** Each group separated by a blank line. */
const file = (...groups: string[]) => `${groups.join("\n\n")}\n\n${USE}\n`;

/** Only the import order findings; the snippets leave some names undefined. */
const orderFindings = async (source: string) => {
  const ruleIds = await lintSource(FILE, source);
  return ruleIds.filter((ruleId) => ruleId === "import/order");
};

describe("import order", () => {
  it("accepts external, then @sahm/*, then @/, then relative", async () => {
    const source = file(
      'import path from "node:path";',
      EXTERNAL,
      WORKSPACE,
      ALIAS,
      `${PARENT}\n${SIBLING}`,
    );

    expect(await orderFindings(source)).toEqual([]);
  });

  it.each([
    ["@sahm/* before external", [WORKSPACE, EXTERNAL]],
    ["@/ before @sahm/*", [ALIAS, WORKSPACE]],
    ["@/ before external", [ALIAS, EXTERNAL]],
    ["relative before @/", [SIBLING, ALIAS]],
    [
      "external before a Node built-in",
      [EXTERNAL, 'import fs from "node:fs";'],
    ],
  ])("rejects %s", async (_, imports) => {
    expect(await orderFindings(file(...imports))).toEqual(["import/order"]);
  });

  it("rejects groups that run together without a blank line", async () => {
    expect(await orderFindings(file(`${EXTERNAL}\n${WORKSPACE}`))).toEqual([
      "import/order",
    ]);
  });

  it("leaves side-effect imports such as stylesheets where they are", async () => {
    expect(await orderFindings(file(ALIAS, NODE))).toEqual([]);
  });
});
