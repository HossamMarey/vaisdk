// @vitest-environment jsdom
/** While an Answer streams, nothing else on the chat screen renders. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

/**
 * Counting renders means looking inside: `count` swaps one function a Module
 * exports for itself, noting each call under the name `describe` gives it.
 */
const { renders, count } = vi.hoisted(() => {
  const renders: string[] = [];

  return {
    renders,
    count: <Props,>(
      module: Record<string, unknown>,
      name: string,
      describe: (props: Props) => string,
    ) => ({
      ...module,
      [name]: (props: Props) => {
        renders.push(describe(props));

        return (module[name] as (props: Props) => unknown)(props);
      },
    }),
  };
});

// The screen calls this each time it renders.
vi.mock("@/modules/ai-settings/hooks/use-ai-settings", async (original) =>
  count(await original(), "useAiSettings", () => "the chat screen"),
);
vi.mock("@/modules/chat/components/message-list", async (original) =>
  count(await original(), "MessageList", () => "the Conversation list"),
);
vi.mock("@/modules/chat/components/composer", async (original) =>
  count(await original(), "Composer", () => "the composer"),
);
vi.mock("@/modules/chat/components/queued-messages", async (original) =>
  count(await original(), "QueuedMessages", () => "the queue"),
);
vi.mock("@/modules/chat/components/message-item", async (original) =>
  count(
    await original(),
    "MessageItem",
    ({ isStreaming }: { isStreaming?: boolean }) =>
      isStreaming ? "the streaming Answer" : "another Message",
  ),
);
vi.mock("@/modules/chat/components/answer-actions", async (original) =>
  count(await original(), "AnswerActions", () => "another Answer's actions"),
);

const TEXT = [
  "Alpha opens the Answer.",
  "Bravo comes next, with plenty of words still to arrive one at a time.",
  "- and a list\n- of two items",
  "Charlie closes it.",
].join("\n\n");

const getLiveText = () => document.querySelector("[data-live]")?.textContent;

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it("renders only the streaming Answer while its text arrives", async () => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [{ type: "text", text: TEXT }],
      },
      isExactMatch: true,
    }),
  });
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale: "en" }) }));
  const user = userEvent.setup();
  const ask = (text: string) =>
    user.type(
      screen.getByRole("textbox", { name: "Message" }),
      `${text}{Enter}`,
    );
  // An earlier question and Answer, which must stay as they are.
  await ask("First");
  await screen.findByRole("button", { name: "Copy" });

  server.holdBefore((_, sentText) => sentText.includes("Bravo"));
  await ask("Second");
  await waitFor(() => expect(getLiveText()).toContain("Bravo"));
  // With a Queued message waiting, so there is a queue to leave alone.
  await ask("Third");
  expect(screen.getByRole("list", { name: "Queued messages" })).toBeDefined();
  renders.length = 0;

  server.holdBefore((_, sentText) => sentText.includes("Charlie"));
  server.release();
  await waitFor(() => expect(getLiveText()).toContain("Charlie"));

  expect([...new Set(renders)]).toEqual(["the streaming Answer"]);

  server.release();
  // The Queued message goes by itself, and gets an Answer too.
  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: "Copy" })).toHaveLength(3),
  );
});
