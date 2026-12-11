// @vitest-environment jsdom
/** The long Conversation page, with its requests answered by the real chat route. */
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { MAX_CHAT_REQUEST_BYTES } from "@sahm/shared";
import type { ChatMessage } from "@sahm/shared";
import { SCRIPTED_ANSWERS } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { saveDemoSettings } from "../chat/saved-settings";
import LongConversationPage from "./page";

// jsdom can't draw diagrams.
vi.mock("mermaid", () => ({
  default: { initialize: vi.fn(), render: async () => ({ svg: "<svg />" }) },
}));

const NEW_ANSWER = "This Answer is new.";
const ARABIC = /\p{Script=Arabic}/u;

/** Sends a Message from the page, and gives back the request that carried it. */
const sendFromPage = async (text: string) => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "new-answer",
        language: "en",
        prompt: text,
        keywords: ["new"],
        steps: [{ type: "text", text: NEW_ANSWER }],
      },
      isExactMatch: true,
    }),
  });
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(
    await LongConversationPage({ params: Promise.resolve({ locale: "en" }) }),
  );

  await userEvent
    .setup()
    .type(screen.getByLabelText("Message"), `${text}{Enter}`);
  await screen.findByText(NEW_ANSWER, undefined, { timeout: 20_000 });

  const body = String(fetch.mock.lastCall?.[1]?.body);

  return {
    byteLength: new TextEncoder().encode(body).byteLength,
    messages: (JSON.parse(body) as { messages: ChatMessage[] }).messages,
  };
};

const getText = ({ parts }: ChatMessage) =>
  parts.map((part) => (part.type === "text" ? part.text : "")).join("");

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it("opens on about 200 Messages, where sending works", async () => {
  const { byteLength, messages } = await sendFromPage("One more question");
  const history = messages.slice(0, -1);
  const questions = history.filter(({ role }) => role === "user");
  const answers = history.filter(({ role }) => role === "assistant");
  const longQuestions = questions.filter(
    (message) => getText(message).length > 1000,
  );

  expect(history.length).toBeGreaterThanOrEqual(190);
  expect(history.length).toBeLessThanOrEqual(210);
  expect(answers).toHaveLength(questions.length);
  expect(new Set(history.map(({ id }) => id)).size).toBe(history.length);

  // Made from every Scripted answer, in both languages.
  const answered = answers.map(getText).join("\n");

  for (const { steps } of SCRIPTED_ANSWERS) {
    for (const step of steps) {
      if (step.type === "text") {
        expect(answered).toContain(step.text);
      }
    }
  }
  // And some long Messages from the person, in both languages.
  expect(longQuestions.some((message) => ARABIC.test(getText(message)))).toBe(
    true,
  );
  expect(longQuestions.some((message) => !ARABIC.test(getText(message)))).toBe(
    true,
  );

  // The chat route reads it, with room left to carry on the Conversation.
  expect(byteLength).toBeLessThan(MAX_CHAT_REQUEST_BYTES * 0.75);
}, 60_000);
