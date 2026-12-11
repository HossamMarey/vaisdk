// @vitest-environment jsdom
/** Editing a sent Message or a Queued message, with the real routes behind. */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

/** Words from the last sentence of the quadratic formula Scripted answer. */
const ANSWER_END = "So the solutions are";

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

type Chat = Awaited<ReturnType<typeof openChat>>;

const getComposer = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const getTexts = (name: string) =>
  screen
    .queryAllByRole("article", { name })
    .map((article) => article.textContent);
const getMessages = () => getTexts("You");
const getAnswers = () => getTexts("Answer");

const click = ({ user }: Chat, name: string) =>
  user.click(screen.getByRole("button", { name }));

/** Asks, and waits for the whole Answer. */
const ask = async ({ user }: Chat, text: string) => {
  const count = getAnswers().length;
  await user.type(getComposer(), `${text}{Enter}`);
  await waitFor(() => {
    expect(getAnswers()).toHaveLength(count + 1);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });
};

/** The Edit button under the person's Message that says this. */
const getEditButton = (text: string) => {
  const row = screen
    .getAllByRole("article", { name: "You" })
    .find((article) => article.textContent === text)
    ?.closest<HTMLElement>("[role='listitem']");

  if (!row) {
    throw new Error(`There is no Message that says ${text}`);
  }
  return within(row).getByRole("button", { name: "Edit" });
};

const queryButtons = () =>
  ["Send", "Save", "Queue", "Stop", "Cancel"].filter((name) =>
    screen.queryByRole("button", { name }),
  );

/** Stops the Answer, and lets the half second pass that follows. */
const stop = async (chat: Chat) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  await click(chat, "Stop");
  vi.advanceTimersByTime(500);
};

/** Puts something else in the composer, which holds the text being edited. */
const retype = async ({ user }: Chat, text: string) => {
  await user.clear(getComposer());
  await user.type(getComposer(), text);
};

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("editing a sent Message", () => {
  it("puts it in the composer, and sending replaces it and removes what followed", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await ask(chat, "Second quadratic question");
    await ask(chat, "Third quadratic question");

    await chat.user.click(getEditButton("Second quadratic question"));

    expect(getComposer().value).toBe("Second quadratic question");
    expect(document.activeElement).toBe(getComposer());

    await retype(chat, "Better quadratic question{Enter}");

    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Better quadratic question",
    ]);
    await waitFor(() => expect(getAnswers().at(-1)).toContain(ANSWER_END));
    expect(chat.fetch).toHaveBeenCalledTimes(4);
  });
});

describe("the composer while a sent Message is edited", () => {
  it("says so, and offers Send and Cancel", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    expect(screen.queryByText("Editing message")).toBeNull();

    await chat.user.click(getEditButton("First quadratic question"));

    expect(screen.getByText("Editing message")).toBeDefined();
    expect(queryButtons()).toEqual(["Send", "Cancel"]);
  });

  it("changes nothing on Cancel, and gives the draft back", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await ask(chat, "Second quadratic question");
    const answers = getAnswers();
    await chat.user.type(getComposer(), "My draft");

    await chat.user.click(getEditButton("First quadratic question"));
    await retype(chat, "Never sent");
    await click(chat, "Cancel");

    expect(getComposer().value).toBe("My draft");
    expect(document.activeElement).toBe(getComposer());
    expect(screen.queryByText("Editing message")).toBeNull();
    expect(queryButtons()).toEqual(["Send"]);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
    expect(getAnswers()).toEqual(answers);
    expect(chat.fetch).toHaveBeenCalledTimes(2);
  });

  it("gives the draft back after Send", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await chat.user.type(getComposer(), "My draft");

    await chat.user.click(getEditButton("First quadratic question"));
    await retype(chat, "Better quadratic question{Enter}");

    expect(getComposer().value).toBe("My draft");
    await waitFor(() =>
      expect(getMessages()).toEqual(["Better quadratic question"]),
    );
  });

  it("keeps that draft when another edit takes over", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await ask(chat, "Second quadratic question");
    await chat.user.type(getComposer(), "My draft");

    await chat.user.click(getEditButton("First quadratic question"));
    await retype(chat, "Half an edit");
    await chat.user.click(getEditButton("Second quadratic question"));

    expect(getComposer().value).toBe("Second quadratic question");

    await click(chat, "Cancel");

    expect(getComposer().value).toBe("My draft");
  });

  it("keeps the changes when its Edit is pressed again", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await chat.user.click(getEditButton("First quadratic question"));
    await retype(chat, "Half an edit");

    await chat.user.click(getEditButton("First quadratic question"));

    expect(getComposer().value).toBe("Half an edit");
  });

  it("doesn't send an edit that is only spaces", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    await chat.user.click(getEditButton("First quadratic question"));

    await retype(chat, "   {Enter}");

    expect(screen.getByText("Editing message")).toBeDefined();
    expect(screen.getByRole("button", { name: "Send" })).toHaveProperty(
      "disabled",
      true,
    );
    expect(chat.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("Edit on a sent Message", () => {
  it("is hidden while an Answer streams", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    chat.server.holdBefore((_, sentText) => sentText.includes("discriminant"));

    await chat.user.type(getComposer(), "Second quadratic question{Enter}");

    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();

    chat.server.release();

    await waitFor(() =>
      expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(2),
    );
  });
});

describe("while a sent Message is edited, nothing else starts an Answer", () => {
  const queryRegenerate = () =>
    screen.queryByRole("button", { name: "Regenerate" });
  const querySendQueued = () =>
    screen.queryByRole("button", { name: "Send queued" });

  it("hides Regenerate until the edit is over", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");

    await chat.user.click(getEditButton("First quadratic question"));
    expect(queryRegenerate()).toBeNull();

    await click(chat, "Cancel");
    expect(queryRegenerate()).not.toBeNull();
  });

  it("hides the paused queue's Send until the edit is over", async () => {
    const chat = await openChat();
    await ask(chat, "First quadratic question");
    chat.server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");
    await stop(chat);
    await waitFor(() => expect(querySendQueued()).not.toBeNull());

    await chat.user.click(getEditButton("First quadratic question"));
    expect(querySendQueued()).toBeNull();

    await click(chat, "Cancel");
    expect(querySendQueued()).not.toBeNull();
  });
});

const queryQueue = () =>
  screen.queryByRole("list", { name: "Queued messages" });
const getQueued = () =>
  Array.from(queryQueue()?.querySelectorAll("li") ?? [], (item) =>
    item.textContent?.trim(),
  );

/** A button of the Queued message that says this. */
const getQueuedButton = (text: string, name: "Edit" | "Remove") => {
  const item = Array.from(queryQueue()?.querySelectorAll("li") ?? []).find(
    (candidate) => candidate.textContent?.trim() === text,
  );

  if (!item) {
    throw new Error(`${text} isn't queued`);
  }
  return within(item).getByRole("button", { name });
};
const editQueued = ({ user }: Chat, text: string) =>
  user.click(getQueuedButton(text, "Edit"));

/** An Answer held partway, with two Messages queued behind it. */
const queueTwo = async (chat: Chat) => {
  chat.server.holdBefore((_, sentText) => sentText.includes("discriminant"));
  await chat.user.type(getComposer(), "First quadratic question{Enter}");
  await waitFor(() => expect(getAnswers().at(-1)).toContain("discriminant"));
  await chat.user.type(getComposer(), "Second quadratic question{Enter}");
  await chat.user.type(getComposer(), "Third quadratic question{Enter}");
};

/** Lets the held Answer end, and waits until it has. */
const endAnswer = async (chat: Chat) => {
  chat.server.release();
  await waitFor(() => {
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });
};

/** Waits until this many Messages are sent and the last is answered. */
const waitForSent = (count: number) =>
  waitFor(() => {
    expect(getAnswers()).toHaveLength(count);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
  });

describe("editing a Queued message", () => {
  it("offers Save and Cancel, with Stop while the Answer streams", async () => {
    const chat = await openChat();
    await queueTwo(chat);

    await editQueued(chat, "Second quadratic question");

    expect(getComposer().value).toBe("Second quadratic question");
    expect(document.activeElement).toBe(getComposer());
    expect(screen.getByText("Editing queued message")).toBeDefined();
    expect(queryButtons()).toEqual(["Save", "Stop", "Cancel"]);

    await chat.user.clear(getComposer());

    // Stop doesn't take Save's place, as it would take Queue's.
    expect(queryButtons()).toEqual(["Save", "Stop", "Cancel"]);
    expect(screen.getByRole("button", { name: "Save" })).toHaveProperty(
      "disabled",
      true,
    );
  });

  it("keeps its place on Save, and gives the draft back", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await chat.user.type(getComposer(), "My draft");

    await editQueued(chat, "Second quadratic question");
    await retype(chat, "Better quadratic question");
    await click(chat, "Save");

    expect(getQueued()).toEqual([
      "Better quadratic question",
      "Third quadratic question",
    ]);
    expect(getComposer().value).toBe("My draft");
    expect(document.activeElement).toBe(getComposer());

    chat.server.release();

    await waitForSent(3);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Better quadratic question",
      "Third quadratic question",
    ]);
  });

  it("changes nothing on Cancel", async () => {
    const chat = await openChat();
    await queueTwo(chat);

    await editQueued(chat, "Third quadratic question");
    await retype(chat, "Never saved");
    await click(chat, "Cancel");

    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);
    expect(getComposer().value).toBe("");
  });

  it("doesn't hold up the ones ahead of it", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Third quadratic question");

    chat.server.release();

    await waitForSent(2);
    expect(getQueued()).toEqual(["Third quadratic question"]);
    expect(getComposer().value).toBe("Third quadratic question");
  });

  it("makes the queue wait when its turn comes, until Save", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Second quadratic question");

    await endAnswer(chat);

    expect(chat.fetch).toHaveBeenCalledTimes(1);
    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);
    expect(screen.queryByRole("button", { name: "Send queued" })).toBeNull();

    await retype(chat, "Better quadratic question{Enter}");

    await waitForSent(3);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Better quadratic question",
      "Third quadratic question",
    ]);
  });

  it("makes the queue wait when its turn comes, until Cancel", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Second quadratic question");
    await endAnswer(chat);

    await retype(chat, "Never saved");
    await click(chat, "Cancel");

    await waitForSent(3);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
      "Third quadratic question",
    ]);
  });

  it("goes on waiting while a sent Message is edited instead", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Second quadratic question");
    await endAnswer(chat);

    await chat.user.click(getEditButton("First quadratic question"));

    expect(chat.fetch).toHaveBeenCalledTimes(1);

    await click(chat, "Cancel");

    await waitForSent(3);
  });

  it("is over once that one is removed, and the next one goes if it was waiting", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await chat.user.type(getComposer(), "My draft");
    await editQueued(chat, "Second quadratic question");
    await endAnswer(chat);

    await chat.user.click(
      getQueuedButton("Second quadratic question", "Remove"),
    );

    expect(screen.queryByText("Editing queued message")).toBeNull();
    expect(getComposer().value).toBe("My draft");
    await waitForSent(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Third quadratic question",
    ]);
  });

  it("goes on when another one is removed", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Third quadratic question");

    await chat.user.click(
      getQueuedButton("Second quadratic question", "Remove"),
    );

    expect(screen.getByText("Editing queued message")).toBeDefined();
    expect(getComposer().value).toBe("Third quadratic question");
  });

  it("stays paused after Stop, with its Send hidden while the first one is edited", async () => {
    const chat = await openChat();
    await queueTwo(chat);
    await editQueued(chat, "Second quadratic question");

    await stop(chat);

    await waitFor(() => expect(screen.getByText("Queue paused")).toBeDefined());
    expect(screen.queryByRole("button", { name: "Send queued" })).toBeNull();

    await click(chat, "Save");

    expect(screen.getByRole("button", { name: "Send queued" })).toBeDefined();
    expect(chat.fetch).toHaveBeenCalledTimes(1);
  });
});

describe("editing in Arabic", () => {
  it("names its controls in Arabic", async () => {
    const chat = await openChat("ar");
    const composer = () => screen.getByRole("textbox", { name: "الرسالة" });
    chat.server.holdBefore((_, sentText) => sentText.length > 0);
    await chat.user.type(composer(), "Explain the quadratic formula{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("article", { name: "الإجابة" })).toBeDefined(),
    );
    await chat.user.type(composer(), "مرحبا{Enter}");

    await click(chat, "تعديل");

    expect(screen.getByText("تعديل رسالة في الانتظار")).toBeDefined();
    expect(screen.getByRole("button", { name: "حفظ" })).toBeDefined();
    await click(chat, "إلغاء");

    chat.server.release();
    await waitFor(() =>
      expect(screen.getAllByRole("article", { name: "أنت" })).toHaveLength(2),
    );
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "إيقاف" })).toBeNull(),
    );
    await chat.user.click(screen.getAllByRole("button", { name: "تعديل" })[0]!);

    expect(screen.getByText("تعديل رسالة مُرسَلة")).toBeDefined();
  });
});
