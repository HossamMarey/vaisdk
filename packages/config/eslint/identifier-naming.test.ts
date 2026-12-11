import { describe, expect, it } from "vitest";

import { lintSource } from "./lint-source";

const NAMING = "@typescript-eslint/naming-convention";

const TYPES_FILE = "packages/shared/src/chat.types.ts";
const UTIL_FILE = "apps/web/common/utils/chat.util.ts";
const CONST_FILE = "apps/web/modules/chat/constants/chat.const.ts";
const COMPONENT_FILE = "apps/web/modules/chat/components/message-card.tsx";

describe("interfaces and types", () => {
  it.each([
    "export interface IMessage { id: string }",
    "export type IMessage = { id: string };",
    "export interface chatMessage { id: string }",
    "export type message_role = 'user';",
  ])("rejects `%s`", async (source) => {
    expect(await lintSource(TYPES_FILE, source)).toEqual([NAMING]);
  });

  it.each([
    "export interface ChatMessage { id: string }",
    "export type MessageRole = 'user';",
    // A name may start with a capital I; only the `I` prefix is banned.
    "export interface Item { id: string }",
  ])("accepts `%s`", async (source) => {
    expect(await lintSource(TYPES_FILE, source)).toEqual([]);
  });
});

describe("props interfaces", () => {
  it("rejects a component file interface without the `Props` suffix", async () => {
    expect(
      await lintSource(
        COMPONENT_FILE,
        "export interface MessageCard { id: string }",
      ),
    ).toEqual([NAMING]);
  });

  it("accepts one with the suffix", async () => {
    expect(
      await lintSource(
        COMPONENT_FILE,
        "export interface MessageCardProps { id: string }",
      ),
    ).toEqual([]);
  });

  it("still rejects an `I` prefix on a props interface", async () => {
    expect(
      await lintSource(
        COMPONENT_FILE,
        "export interface ICardProps { id: string }",
      ),
    ).toEqual([NAMING]);
  });

  it.each([
    "apps/web/modules/chat/store/chat-store-provider.tsx",
    "apps/web/common/components/providers/theme-context.tsx",
  ])("lets %s declare its context value", async (filePath) => {
    expect(
      await lintSource(
        filePath,
        "export interface ThemeValue { name: string }",
      ),
    ).toEqual([]);
  });
});

describe("booleans", () => {
  it.each([
    "export const streaming: boolean = false;",
    "export const streaming = Math.random() > 0.5;",
    "export const STREAMING = true;",
    "export const isstreaming = true;",
    "export const toggle = (open: boolean) => String(open);",
    "export interface ChatState { streaming: boolean }",
    "export interface ChatState { streaming?: boolean }",
    "export class ChatState { streaming = false; }",
  ])("rejects `%s`", async (source) => {
    expect(await lintSource(UTIL_FILE, source)).toEqual([NAMING]);
  });

  it.each([
    "export const isStreaming = false;",
    "export const hasError: boolean = false;",
    "export const shouldFollow = Math.random() > 0.5;",
    "export const canRetry = true;",
    "export const IS_SERVER = typeof globalThis === 'undefined';",
    "export const toggle = (isOpen: boolean) => String(isOpen);",
    "export interface ChatState { isStreaming?: boolean }",
    // A destructured name is chosen where the property is declared.
    "export const read = ({ disabled }: HTMLInputElement) => String(disabled);",
    "declare const input: HTMLInputElement; export const { disabled } = input;",
  ])("accepts `%s`", async (source) => {
    expect(await lintSource(UTIL_FILE, source)).toEqual([]);
  });

  it("accepts shadcn's `asChild` prop", async () => {
    expect(
      await lintSource(
        "apps/web/common/components/ui/button.tsx",
        "export const Button = (props: { asChild?: boolean }) => String(props);",
      ),
    ).toEqual([]);
  });

  it("accepts the Next.js route option `dynamicParams`", async () => {
    expect(
      await lintSource(
        "apps/web/app/[locale]/layout.tsx",
        "export const dynamicParams = false;",
      ),
    ).toEqual([]);
  });
});

describe("constants", () => {
  it.each([
    "export const maxOutputTokens = 4096;",
    "export const Locales = ['en', 'ar'] as const;",
    "export const ENABLED = true;",
    "export const isEnabled = true;",
  ])("rejects `%s` in a constants file", async (source) => {
    expect(await lintSource(CONST_FILE, source)).toEqual([NAMING]);
  });

  it.each([
    "export const MAX_OUTPUT_TOKENS = 4096;",
    "export const LOCALES = ['en', 'ar'] as const;",
    "export const IS_ENABLED = true;",
  ])("accepts `%s` in a constants file", async (source) => {
    expect(await lintSource(CONST_FILE, source)).toEqual([]);
  });
});

describe("variables and functions", () => {
  it.each([
    "export const visible_messages = [];",
    "export const Visible_Messages = [];",
    "export function split_blocks() {}",
  ])("rejects `%s`", async (source) => {
    expect(await lintSource(UTIL_FILE, source)).toEqual([NAMING]);
  });

  it.each([
    "export const visibleMessages = [];",
    "export const MAX_OUTPUT_TOKENS = 4096;",
    "export function splitBlocks() {}",
    "export const ChatScreen = () => null;",
    "declare const body: { max_tokens: number }; export const { max_tokens } = body;",
  ])("accepts `%s`", async (source) => {
    expect(await lintSource(UTIL_FILE, source)).toEqual([]);
  });
});

describe("shadcn's copies in the shared UI folder", () => {
  // As shadcn's CLI writes them: a boolean with no prefix, in a `.tsx` file
  // with an interface that isn't `…Props`.
  const SOURCE =
    "export interface ChartConfig { label: string }\nexport const menu = (inset: boolean) => String(inset);\n";

  it("keep shadcn's names", async () => {
    const filePath = "apps/web/common/components/ui/chart.tsx";

    expect(await lintSource(filePath, SOURCE)).toEqual([]);
  });

  it("are the only files that may", async () => {
    expect(await lintSource(COMPONENT_FILE, SOURCE)).toEqual([NAMING, NAMING]);
  });
});
