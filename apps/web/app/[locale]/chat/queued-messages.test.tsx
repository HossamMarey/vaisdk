// @vitest-environment jsdom
/** Sending while an Answer streams, with the real routes behind the chat. */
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
import { saveDemoSettings, saveLiveSettings } from "./saved-settings";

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

const queryQueue = () =>
  screen.queryByRole("list", { name: "Queued messages" });
const getQueued = () =>
  Array.from(queryQueue()?.querySelectorAll("li") ?? [], (item) =>
    item.textContent?.trim(),
  );

/** Asks a question whose Answer stops partway, until released. */
const askAndHold = async (
  { server, user }: Chat,
  text = "First quadratic question",
) => {
  server.holdBefore((_, sentText) => sentText.includes("discriminant"));
  await user.type(getComposer(), `${text}{Enter}`);
  await waitFor(() => expect(getAnswers().at(-1)).toContain("discriminant"));
};

const waitForAnswers = (count: number) =>
  waitFor(() => {
    expect(getAnswers()).toHaveLength(count);
    expect(getAnswers().at(-1)).toContain(ANSWER_END);
  });

beforeEach(saveDemoSettings);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("queueing a Message while an Answer streams", () => {
  it("holds it above the composer on Enter, and sends it when the Answer ends", async () => {
    const chat = await openChat();
    await askAndHold(chat);

    await chat.user.type(getComposer(), "Second quadratic question{Enter}");

    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(getComposer().value).toBe("");
    expect(getMessages()).toEqual(["First quadratic question"]);
    expect(chat.fetch).toHaveBeenCalledTimes(1);

    chat.server.release();

    await waitForAnswers(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
    expect(queryQueue()).toBeNull();
  });
});

describe("the composer's buttons", () => {
  const queryButtons = () =>
    ["Send", "Queue", "Stop"].filter((name) =>
      screen.queryByRole("button", { name }),
    );

  it("offers Stop while empty, and Queue with Stop beside it once it holds text", async () => {
    const chat = await openChat();
    expect(queryButtons()).toEqual(["Send"]);

    await askAndHold(chat);
    expect(queryButtons()).toEqual(["Stop"]);

    await chat.user.type(getComposer(), "   ");
    expect(queryButtons()).toEqual(["Stop"]);

    await chat.user.type(getComposer(), "Second quadratic question");
    expect(queryButtons()).toEqual(["Queue", "Stop"]);

    await chat.user.click(screen.getByRole("button", { name: "Queue" }));

    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(getComposer().value).toBe("");
    expect(queryButtons()).toEqual(["Stop"]);

    chat.server.release();
    await waitForAnswers(2);
    await waitFor(() => expect(queryButtons()).toEqual(["Send"]));
  });

  it("keeps the main button one element, with its focus, through Send, Stop, Queue and Save", async () => {
    const chat = await openChat();
    chat.server.holdBefore((_, sentText) => sentText.includes("discriminant"));
    await chat.user.type(getComposer(), "First quadratic question");
    const main = screen.getByRole("button", { name: "Send" });

    await chat.user.click(main);

    await waitFor(() => expect(getAnswers().at(-1)).toContain("discriminant"));
    expect(screen.getByRole("button", { name: "Stop" })).toBe(main);

    await chat.user.type(getComposer(), "Second quadratic question");
    expect(screen.getByRole("button", { name: "Queue" })).toBe(main);

    await chat.user.click(main);
    expect(screen.getByRole("button", { name: "Stop" })).toBe(main);
    expect(document.activeElement).toBe(main);

    await chat.user.click(screen.getByRole("button", { name: "Edit" }));
    expect(screen.getByRole("button", { name: "Save" })).toBe(main);

    main.focus();
    chat.server.release();

    await waitFor(() => expect(getAnswers().at(-1)).toContain(ANSWER_END));
    expect(screen.getByRole("button", { name: "Save" })).toBe(main);
    expect(document.activeElement).toBe(main);
  });

  it("doesn't send when a double-click on Stop lands on what took its place", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");

    await chat.user.click(screen.getByRole("button", { name: "Stop" }));
    await chat.user.click(screen.getByRole("button", { name: "Send" }));

    expect(getComposer().value).toBe("Second quadratic question");
    expect(chat.fetch).toHaveBeenCalledTimes(1);
  });

  it("names each icon button in a tooltip instead of a title", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");

    for (const name of ["Stop", "Queue"]) {
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("title")).toBeNull();

      await chat.user.hover(button);

      await waitFor(() =>
        expect(screen.getByRole("tooltip").textContent).toBe(name),
      );
      await chat.user.unhover(button);
      await waitFor(() => expect(screen.queryByRole("tooltip")).toBeNull());
    }
  });

  it("shows a tooltip only once the pointer rests on a button, so clicking flashes none", async () => {
    const chat = await openChat();
    await askAndHold(chat);

    await chat.user.hover(screen.getByRole("button", { name: "Stop" }));

    expect(screen.queryByRole("tooltip")).toBeNull();
    await waitFor(() => expect(screen.getByRole("tooltip")).toBeDefined());
  });

  it("keeps focus on the Stop beside Queue while its tooltip opens", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");

    await chat.user.tab();

    await waitFor(() => expect(screen.getByRole("tooltip")).toBeDefined());
    expect(document.activeElement).toBe(
      screen.getByRole("button", { name: "Stop" }),
    );
  });

  it("moves focus to the composer when the Answer ends and takes Stop away from under it", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");
    screen.getByRole("button", { name: "Stop" }).focus();

    chat.server.release();

    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Stop" })).toBeNull(),
    );
    expect(document.activeElement).toBe(getComposer());
  });
});

describe("the Queued messages", () => {
  const getRemoveButton = (text: string) => {
    const item = screen.getByText(text).closest("li");

    if (!item) {
      throw new Error(`${text} isn't queued`);
    }
    return within(item).getByRole("button", { name: "Remove" });
  };

  it("show in order, and each is sent after the Answer before it", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");

    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);

    chat.server.release();

    await waitForAnswers(3);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
      "Third quadratic question",
    ]);
  });

  it("each have Remove, which keeps that one from being sent", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");

    await chat.user.click(getRemoveButton("Second quadratic question"));

    expect(getQueued()).toEqual(["Third quadratic question"]);
    expect(document.activeElement).toBe(getComposer());

    chat.server.release();

    await waitForAnswers(2);
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Third quadratic question",
    ]);
  });
});

describe("sending a Queued message by itself", () => {
  it("uses the Model and Effort chosen at that moment, not when it was queued", async () => {
    saveLiveSettings();
    const { server, user } = await openChat();
    server.provider.holdBefore((sentText) => sentText.length > 0);
    await user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toEqual(["A real"]));
    await user.type(getComposer(), "Second question{Enter}");

    await user.click(screen.getByRole("button", { name: /^Model:/ }));
    await user.click(
      screen.getByRole("menuitemradio", { name: "Gemini 4 Neon" }),
    );
    await user.click(screen.getByRole("button", { name: /^Effort:/ }));
    await user.click(screen.getByRole("menuitemradio", { name: "High" }));
    server.provider.release();

    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    const request = server.provider.requests.at(-1);
    expect(request?.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );
    expect(request?.body).toHaveProperty(
      "generationConfig.thinkingConfig.thinkingLevel",
      "high",
    );
  });

  it("counts an Answer cut off at the length limit as finished", async () => {
    saveLiveSettings();
    const { server, user } = await openChat();
    server.provider.cutOff();
    server.provider.holdBefore((sentText) => sentText.length > 0);
    await user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toEqual(["A real"]));
    await user.type(getComposer(), "Second question{Enter}");

    server.provider.release();

    await waitFor(() =>
      expect(getMessages()).toEqual(["First question", "Second question"]),
    );
    expect(screen.getAllByText("Cut off at the length limit")).not.toEqual([]);
  });
});

describe("a paused queue", () => {
  const querySendQueued = () =>
    screen.queryByRole("button", { name: "Send queued" });
  const getSendQueued = () =>
    screen.getByRole("button", { name: "Send queued" });

  /** Two Messages queued behind an Answer that is then stopped. */
  const stopWithTwoQueued = async (chat: Chat) => {
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    await chat.user.type(getComposer(), "Third quadratic question{Enter}");
    await chat.user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(getSendQueued()).toBeDefined());
  };

  it("waits after Stop, until its Send button is pressed", async () => {
    const chat = await openChat();

    await stopWithTwoQueued(chat);

    expect(chat.fetch).toHaveBeenCalledTimes(1);
    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);

    await chat.user.click(getSendQueued());

    expect(document.activeElement).toBe(getComposer());
    await waitFor(() => expect(getMessages()).toHaveLength(3));
    await waitFor(() => expect(getAnswers().at(-1)).toContain(ANSWER_END));
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
      "Third quadratic question",
    ]);
    expect(queryQueue()).toBeNull();
    expect(querySendQueued()).toBeNull();
  });

  it("offers Send only while no Answer is streaming", async () => {
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");
    expect(querySendQueued()).toBeNull();

    await chat.user.click(screen.getByRole("button", { name: "Stop" }));
    await waitFor(() => expect(getSendQueued()).toBeDefined());

    chat.server.holdBefore((next) => next.type === "start");
    await chat.user.click(screen.getByRole("button", { name: "Regenerate" }));

    await waitFor(() => expect(querySendQueued()).toBeNull());
    chat.server.release();
    await waitFor(() => expect(getSendQueued()).toBeDefined());
  });

  it("sends a Message from the composer at once, ahead of the queue, and stays paused", async () => {
    const chat = await openChat();
    await stopWithTwoQueued(chat);

    await chat.user.type(getComposer(), "Urgent quadratic question{Enter}");

    await waitFor(() => expect(getAnswers().at(-1)).toContain(ANSWER_END));
    await waitFor(() => expect(getSendQueued()).toBeDefined());
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Urgent quadratic question",
    ]);
    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
    ]);
    expect(chat.fetch).toHaveBeenCalledTimes(2);
  });

  it("adds what is queued during a later Answer to the end, still paused", async () => {
    const chat = await openChat();
    await stopWithTwoQueued(chat);
    await askAndHold(chat, "Urgent quadratic question");

    await chat.user.type(getComposer(), "Fourth quadratic question{Enter}");
    chat.server.release();

    await waitFor(() => expect(getSendQueued()).toBeDefined());
    expect(getQueued()).toEqual([
      "Second quadratic question",
      "Third quadratic question",
      "Fourth quadratic question",
    ]);
  });

  it("is over once it's emptied, so the next Queued message sends itself", async () => {
    const chat = await openChat();
    await stopWithTwoQueued(chat);

    for (const button of screen.getAllByRole("button", { name: "Remove" })) {
      await chat.user.click(button);
    }
    expect(queryQueue()).toBeNull();
    expect(querySendQueued()).toBeNull();

    await askAndHold(chat, "Fourth quadratic question");
    await chat.user.type(getComposer(), "Fifth quadratic question{Enter}");
    chat.server.release();

    await waitFor(() =>
      expect(getMessages().at(-1)).toBe("Fifth quadratic question"),
    );
  });

  it("waits after a failure, even once Retry works", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const chat = await openChat();
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question{Enter}");

    chat.server.fail(new TypeError("network error"));

    await screen.findByRole("alert");
    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(getSendQueued()).toBeDefined();

    await chat.user.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(getAnswers().at(-1)).toContain(ANSWER_END));
    await waitFor(() => expect(getSendQueued()).toBeDefined());
    expect(getQueued()).toEqual(["Second quadratic question"]);
    expect(chat.fetch).toHaveBeenCalledTimes(2);

    await chat.user.click(getSendQueued());

    await waitFor(() => expect(getAnswers()).toHaveLength(2));
    expect(getMessages()).toEqual([
      "First quadratic question",
      "Second quadratic question",
    ]);
  });

  it("is cleared by starting a new Conversation", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    saveLiveSettings();
    const chat = await openChat();
    chat.server.provider.holdBefore((sentText) => sentText.length > 0);
    await chat.user.type(getComposer(), "First question{Enter}");
    await waitFor(() => expect(getAnswers()).toEqual(["A real"]));
    await chat.user.type(getComposer(), "Second question{Enter}");
    chat.server.provider.fail(new TypeError("terminated"));
    await screen.findByRole("alert");
    chat.server.provider.respondWith(413, { error: { message: "too long" } });
    await chat.user.click(screen.getByRole("button", { name: "Retry" }));

    await chat.user.click(
      await screen.findByRole("button", { name: "New conversation" }),
    );

    expect(queryQueue()).toBeNull();
    expect(getMessages()).toEqual([]);
  });
});

describe("just after Stop", () => {
  /** Stops an Answer with a draft typed, so Send takes the buttons' place. */
  const stopWithDraft = async (chat: Chat) => {
    await askAndHold(chat);
    await chat.user.type(getComposer(), "Second quadratic question");
    vi.useFakeTimers({ toFake: ["Date"] });
    await chat.user.click(screen.getByRole("button", { name: "Stop" }));

    return screen.findByRole("button", { name: "Send" });
  };

  it("ignores clicks on what took its place for half a second", async () => {
    const chat = await openChat();
    const send = await stopWithDraft(chat);

    vi.advanceTimersByTime(499);
    await chat.user.click(send);

    expect(chat.fetch).toHaveBeenCalledTimes(1);
    expect(getComposer().value).toBe("Second quadratic question");

    vi.advanceTimersByTime(1);
    await chat.user.click(send);

    await waitFor(() => expect(getMessages()).toHaveLength(2));
  });

  it("still sends on Enter in the text box", async () => {
    const chat = await openChat();
    await stopWithDraft(chat);

    await chat.user.type(getComposer(), "{Enter}");

    await waitFor(() => expect(getMessages()).toHaveLength(2));
  });
});

describe("the queue in Arabic", () => {
  it("names its controls in Arabic, and gives each Queued message its own direction", async () => {
    const { server, user } = await openChat("ar");
    server.holdBefore((_, sentText) => sentText.length > 0);
    const composer = () => screen.getByRole("textbox", { name: "الرسالة" });
    await user.type(composer(), "Explain the quadratic formula{Enter}");
    await waitFor(() =>
      expect(screen.getByRole("article", { name: "الإجابة" })).toBeDefined(),
    );

    await user.type(composer(), "مرحبا");
    expect(screen.getByRole("button", { name: "إيقاف" })).toBeDefined();
    await user.click(
      screen.getByRole("button", { name: "إضافة إلى الانتظار" }),
    );
    await user.type(composer(), "Hello to you{Enter}");

    const queue = screen.getByRole("list", { name: "رسائل في الانتظار" });
    expect(screen.getByText("التالي")).toBeDefined();
    expect(
      within(queue).getAllByRole("button", { name: "إزالة" }),
    ).toHaveLength(2);
    expect(
      ["مرحبا", "Hello to you"].map((text) => {
        const line = within(queue).getByText(text);

        return [line.getAttribute("dir"), line.getAttribute("lang")];
      }),
    ).toEqual([
      ["rtl", "ar"],
      ["ltr", "en"],
    ]);

    await user.click(screen.getByRole("button", { name: "إيقاف" }));

    expect(
      await screen.findByRole("button", { name: "إرسال المنتظِرة" }),
    ).toBeDefined();
    expect(screen.getByText("قائمة الانتظار متوقفة مؤقتًا")).toBeDefined();
  });
});
