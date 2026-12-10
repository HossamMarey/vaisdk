// @vitest-environment jsdom
/** Up and Down in the composer bring back the person's earlier Messages. */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

/** A short Answer, so that asking is quick. */
const ANSWER_TEXT = "Here is the Answer.";

const openChat = async () => {
  const server = createChatTestServer({
    chooseAnswer: () => ({
      answer: {
        id: "test-answer",
        language: "en",
        prompt: "Go",
        keywords: ["go"],
        steps: [{ type: "text", text: ANSWER_TEXT }],
      },
      isExactMatch: true,
    }),
  });
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale: "en" }) }));

  return { server, user: userEvent.setup() };
};

type Chat = Awaited<ReturnType<typeof openChat>>;

const getComposer = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });

/** Asks, and waits for the whole Answer. */
const ask = async ({ user }: Chat, text: string) => {
  const count = screen.queryAllByRole("button", { name: "Copy" }).length;
  await user.type(getComposer(), `${text}{Enter}`);
  await waitFor(() =>
    expect(screen.getAllByRole("button", { name: "Copy" })).toHaveLength(
      count + 1,
    ),
  );
};

/** Presses an arrow key in the composer, and gives back what it then says. */
const press = async ({ user }: Chat, key: "ArrowUp" | "ArrowDown") => {
  await user.type(getComposer(), `{${key}}`);

  return getComposer().value;
};

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("Up in an empty composer", () => {
  it("brings back the earlier Messages, newest first, as far as the first", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await ask(chat, "Second question");
    await ask(chat, "Third question");

    expect(await press(chat, "ArrowUp")).toBe("Third question");
    expect(await press(chat, "ArrowUp")).toBe("Second question");
    expect(await press(chat, "ArrowUp")).toBe("First question");
    expect(await press(chat, "ArrowUp")).toBe("First question");
  });

  it("goes forward again on Down, and back to empty", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await ask(chat, "Second question");
    await press(chat, "ArrowUp");
    await press(chat, "ArrowUp");

    expect(await press(chat, "ArrowDown")).toBe("Second question");
    expect(await press(chat, "ArrowDown")).toBe("");
    expect(await press(chat, "ArrowDown")).toBe("");
    // From empty, it starts at the newest again.
    expect(await press(chat, "ArrowUp")).toBe("Second question");
  });
});

describe("once the text is changed", () => {
  it("leaves it alone on Up and Down", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await ask(chat, "Second question");
    await press(chat, "ArrowUp");

    await chat.user.type(getComposer(), "!");

    expect(await press(chat, "ArrowUp")).toBe("Second question!");
    expect(await press(chat, "ArrowDown")).toBe("Second question!");
  });

  it("stays that way when the change is taken back", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await ask(chat, "Second question");
    await press(chat, "ArrowUp");

    await chat.user.type(getComposer(), "!{Backspace}");

    expect(await press(chat, "ArrowUp")).toBe("Second question");
  });

  it("starts at the newest again once the composer is empty", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await ask(chat, "Second question");
    await press(chat, "ArrowUp");
    await press(chat, "ArrowUp");

    await chat.user.clear(getComposer());

    expect(await press(chat, "ArrowUp")).toBe("Second question");
  });

  it("leaves the person's own draft alone", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await chat.user.type(getComposer(), "My draft");

    expect(await press(chat, "ArrowUp")).toBe("My draft");
    expect(await press(chat, "ArrowDown")).toBe("My draft");
  });
});

/** An Answer held partway, with a Message queued behind it. */
const queueOne = async (chat: Chat) => {
  chat.server.holdBefore((_, sentText) => sentText.length > 0);
  await chat.user.type(getComposer(), "Sent question{Enter}");
  await waitFor(() =>
    expect(screen.getByRole("button", { name: "Stop" })).toBeDefined(),
  );
  await chat.user.type(getComposer(), "Queued question{Enter}");
  expect(screen.getByRole("list", { name: "Queued messages" })).toBeDefined();
};

it("leaves out Queued messages, which aren't sent yet", async () => {
  const chat = await openChat();
  await queueOne(chat);

  expect(await press(chat, "ArrowUp")).toBe("Sent question");
  expect(await press(chat, "ArrowUp")).toBe("Sent question");
});

describe("while editing, Up brings nothing back", () => {
  it("in a sent Message's edit", async () => {
    const chat = await openChat();
    await ask(chat, "First question");
    await chat.user.click(screen.getByRole("button", { name: "Edit" }));
    await chat.user.clear(getComposer());

    expect(await press(chat, "ArrowUp")).toBe("");

    await chat.user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(await press(chat, "ArrowUp")).toBe("First question");
  });

  it("in a Queued message's edit", async () => {
    const chat = await openChat();
    await queueOne(chat);
    await chat.user.click(screen.getByRole("button", { name: "Edit" }));
    await chat.user.clear(getComposer());

    expect(await press(chat, "ArrowUp")).toBe("");
  });
});

it("keeps out of an input method's way", async () => {
  const chat = await openChat();
  await ask(chat, "First question");

  // Safari can report a key of the word being typed with `isComposing` false.
  for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
    fireEvent.keyDown(getComposer(), { key: "ArrowUp", ...init });
    expect(getComposer().value).toBe("");
  }
  fireEvent.compositionStart(getComposer());
  expect(await press(chat, "ArrowUp")).toBe("");

  fireEvent.compositionEnd(getComposer());
  expect(await press(chat, "ArrowUp")).toBe("First question");
});

it("leaves the arrows alone with a modifier key, which selects or jumps", async () => {
  const chat = await openChat();
  await ask(chat, "First question");
  await ask(chat, "Second question");
  await press(chat, "ArrowUp");

  for (const modifier of ["shiftKey", "ctrlKey", "altKey", "metaKey"]) {
    const isLeftAlone = fireEvent.keyDown(getComposer(), {
      key: "ArrowUp",
      [modifier]: true,
    });

    expect(isLeftAlone).toBe(true);
    expect(getComposer().value).toBe("Second question");
  }
});
