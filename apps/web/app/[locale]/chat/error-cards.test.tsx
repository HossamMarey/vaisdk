// @vitest-environment jsdom
/** The card for each Error code, with the real routes behind the chat. */
import {
  act,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { GOOD_API_KEY } from "../../api/provider-stand-in";
import ChatPage from "./page";
import { saveLiveSettings } from "./saved-settings";

const QUESTION = "What is the capital of Egypt?";
/** Stands for anything the Provider writes about a failure. */
const PROVIDER_WORDS = "the-providers-own-words";

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

type Chat = Awaited<ReturnType<typeof openChat>>;

const getComposer = () => screen.getByRole<HTMLTextAreaElement>("textbox");
const ask = ({ user }: Chat, text = QUESTION) =>
  user.type(getComposer(), `${text}{Enter}`);

const findCard = () => screen.findByRole("alert");
const getActions = (card: HTMLElement) =>
  within(card)
    .queryAllByRole("button")
    .map((button) => button.textContent);

/** Makes Google turn the next requests down with this status. */
const refuse =
  (status: number, headers?: Record<string, string>) =>
  ({ server }: Chat) =>
    server.provider.respondWith(
      status,
      { error: { message: PROVIDER_WORDS } },
      headers,
    );

/** What brings each Error code about. */
const FAILURES = {
  invalid_key: refuse(401),
  insufficient_quota: refuse(402),
  rate_limited: refuse(429, { "retry-after": "30" }),
  model_not_found: refuse(404),
  context_too_long: refuse(413),
  provider_unavailable: refuse(503),
  content_filtered: ({ server }: Chat) => server.provider.block(),
  network: ({ fetch }: Chat) => {
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
  },
  unknown: refuse(418),
};

beforeEach(() => {
  saveLiveSettings();
  // The server logs each failure.
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

type Code = keyof typeof FAILURES;

const CARDS: Record<"en" | "ar", [Code, message: string, actions: string[]][]> =
  {
    en: [
      ["invalid_key", "Your API key was rejected.", ["Change key"]],
      [
        "insufficient_quota",
        "This account has no credit left.",
        ["Change key or provider"],
      ],
      [
        "rate_limited",
        "Too many requests.Retrying in 30s…",
        ["Retry now", "Stop"],
      ],
      [
        "model_not_found",
        "This model isn't available for your key.",
        ["Pick another model"],
      ],
      [
        "context_too_long",
        "The conversation is too long for this model.",
        ["New conversation"],
      ],
      [
        "provider_unavailable",
        "The provider is having trouble.",
        ["Retry", "Switch provider"],
      ],
      [
        "content_filtered",
        "The provider declined this request.",
        ["Edit message"],
      ],
      ["network", "You're offline.", ["Retry"]],
      ["unknown", "Something went wrong.", ["Retry"]],
    ],
    ar: [
      ["invalid_key", "تم رفض مفتاح API.", ["تغيير المفتاح"]],
      [
        "insufficient_quota",
        "لم يتبقَّ رصيد في هذا الحساب.",
        ["تغيير المفتاح أو المزوّد"],
      ],
      [
        "rate_limited",
        "طلبات كثيرة جدًا.ستُعاد المحاولة خلال 30 ث…",
        ["أعد المحاولة الآن", "إيقاف"],
      ],
      [
        "model_not_found",
        "هذا النموذج غير متاح لمفتاحك.",
        ["اختيار نموذج آخر"],
      ],
      [
        "context_too_long",
        "المحادثة أطول مما يستوعبه هذا النموذج.",
        ["محادثة جديدة"],
      ],
      [
        "provider_unavailable",
        "يواجه المزوّد مشكلة.",
        ["إعادة المحاولة", "تغيير المزوّد"],
      ],
      ["content_filtered", "رفض المزوّد هذا الطلب.", ["تعديل الرسالة"]],
      ["network", "أنت غير متصل بالإنترنت.", ["إعادة المحاولة"]],
      ["unknown", "حدث خطأ ما.", ["إعادة المحاولة"]],
    ],
  };

describe.each(["en", "ar"] as const)("the error card in %s", (locale) => {
  it.each(CARDS[locale])(
    "says what happened and offers what fixes it for %s",
    async (code, message, actions) => {
      const chat = await openChat(locale);
      FAILURES[code](chat);

      await ask(chat);

      const card = await findCard();
      expect(card.textContent).toContain(message);
      expect(getActions(card)).toEqual(actions);
      // No technical detail: not the code, and nothing the Provider wrote.
      expect(document.body.textContent).not.toContain(code);
      expect(document.body.textContent).not.toContain(PROVIDER_WORDS);
    },
  );
});

describe("an unknown failure's card", () => {
  it.each([
    ["en", "Error ID:"],
    ["ar", "معرّف الخطأ:"],
  ])(
    "shows the short error ID the server logged, in %s",
    async (locale, label) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const chat = await openChat(locale);
      FAILURES.unknown(chat);

      await ask(chat);

      const card = await findCard();
      const errorId = log.mock.calls[0]?.at(-1) as string;
      expect(errorId).toMatch(/^[0-9a-f]{8}$/);
      expect(card.textContent).toContain(`${label} ${errorId}`);
    },
  );

  it.each([
    [
      "a response that isn't Sahm's",
      () => new Response("<h1>502 Bad Gateway</h1>", { status: 502 }),
    ],
    [
      "a request Sahm's server can't read",
      () => Response.json({ error: "invalid_request" }, { status: 400 }),
    ],
  ])("has an error ID, logged in the browser, for %s", async (_, respond) => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const chat = await openChat();
    chat.fetch.mockResolvedValueOnce(respond());

    await ask(chat);

    const card = await findCard();
    const errorId = /Error ID: ([0-9a-f]{8})/.exec(card.textContent)?.[1];
    expect(errorId).toBeDefined();
    expect(log.mock.calls.flat()).toContain(errorId);
    // It's the same one for as long as the card is there to be reported.
    await chat.user.type(getComposer(), "Not sent yet");
    expect(card.textContent).toContain(errorId);
  });
});

describe("a key check that fails", () => {
  it.each([
    [402, "This account has no credit left."],
    [429, "Too many requests. Wait a moment, then try again."],
  ])("says why for a %i", async (status, message) => {
    const chat = await openChat();
    refuse(status)(chat);

    await chat.user.click(screen.getByRole("button", { name: "AI settings" }));
    await chat.user.type(screen.getByLabelText("Google API key"), "a-key");
    await chat.user.click(
      screen.getByRole("button", { name: "Save and start" }),
    );

    expect((await findCard()).textContent).toBe(message);
  });
});

const getQuestions = () =>
  screen
    .queryAllByRole("article", { name: "You" })
    .map((article) => article.textContent);
const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);

const queryCard = () => screen.queryByRole("alert");
const click = ({ user }: Chat, name: string) =>
  user.click(screen.getByRole("button", { name }));
const queryRetry = () => screen.queryByRole("button", { name: "Retry" });

/** Asks, and waits for the card that this failure brings. */
const askAndFail = async (code: Code, chat?: Chat) => {
  const opened = chat ?? (await openChat());
  FAILURES[code](opened);
  await ask(opened);
  await findCard();

  return opened;
};

/** The AI never fails again: the next request gets a whole Answer. */
const fix = ({ server }: Chat) => {
  server.provider.recover();
  server.provider.answerWith("Cairo.");
};

/** Waits for the Answer, with the question still asked only once. */
const expectAnswered = async () => {
  await waitFor(() => expect(getAnswers()).toEqual(["Cairo."]));
  expect(getQuestions()).toEqual([QUESTION]);
  expect(queryCard()).toBeNull();
};

describe("what survives a failed Answer", () => {
  it.each(Object.keys(FAILURES) as Code[])(
    "includes the question and what's typed, after %s",
    async (code) => {
      const chat = await openChat();
      FAILURES[code](chat);
      await ask(chat);
      await chat.user.type(getComposer(), "Not sent yet");

      await findCard();

      expect(getQuestions()).toEqual([QUESTION]);
      expect(getComposer().value).toBe("Not sent yet");
    },
  );

  it("includes the text that arrived before the stream failed", async () => {
    const chat = await openChat();
    chat.server.provider.answerWith("The capital ", "is");
    chat.server.provider.endWith();

    await ask(chat);
    await findCard();

    expect(getAnswers()).toEqual(["The capital is"]);
  });
});

describe("Retry", () => {
  it.each(["provider_unavailable", "network", "unknown"] as const)(
    "after %s gets the Answer, without repeating the question",
    async (code) => {
      const chat = await askAndFail(code);
      fix(chat);

      await click(chat, "Retry");

      await expectAnswered();
      expect(document.activeElement).toBe(getComposer());
    },
  );

  it("replaces the partial Answer", async () => {
    const chat = await openChat();
    chat.server.provider.answerWith("Half");
    chat.server.provider.endWith();
    await ask(chat);
    await findCard();
    fix(chat);

    await click(chat, "Retry");

    await expectAnswered();
  });
});

describe("a rejected key", () => {
  it.each([
    ["invalid_key", "Change key"],
    ["insufficient_quota", "Change key or provider"],
    ["provider_unavailable", "Switch provider"],
  ] as const)("after %s, %s opens AI settings", async (code, action) => {
    const chat = await askAndFail(code);

    await click(chat, action);

    expect(screen.getByRole("dialog", { name: "AI settings" })).toBeDefined();
  });

  it.each([
    ["invalid_key", "Change key"],
    ["provider_unavailable", "Switch provider"],
  ] as const)(
    "after %s, closing AI settings returns focus to %s",
    async (code, action) => {
      const chat = await askAndFail(code);
      await click(chat, action);

      await chat.user.keyboard("{Escape}");

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() =>
        expect(document.activeElement).toBe(
          screen.getByRole("button", { name: action }),
        ),
      );
    },
  );

  it.each([
    ["invalid_key", "Change key"],
    ["insufficient_quota", "Change key or provider"],
  ] as const)(
    "after %s, offers Retry once a new key is saved",
    async (code, action) => {
      const chat = await askAndFail(code);
      expect(queryRetry()).toBeNull();
      fix(chat);

      await click(chat, action);
      await chat.user.type(
        screen.getByLabelText("Google API key"),
        GOOD_API_KEY,
      );
      await click(chat, "Save and start");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await click(chat, "Retry");

      await expectAnswered();
    },
  );
});

describe("an unavailable Model", () => {
  it("can be swapped from the card, and Retry uses the new one", async () => {
    const chat = await askAndFail("model_not_found");
    expect(queryRetry()).toBeNull();
    fix(chat);

    await click(chat, "Pick another model");
    await chat.user.click(
      screen.getByRole("menuitemradio", { name: "Gemini 4 Neon" }),
    );
    await click(chat, "Retry");

    await expectAnswered();
    expect(chat.server.provider.requests.at(-1)?.url.pathname).toContain(
      "gemini-4-neon",
    );
  });
});

describe("a Conversation that is too long", () => {
  it("is cleared by New conversation, keeping what's typed", async () => {
    const chat = await openChat();
    await ask(chat, "An earlier question");
    await waitFor(() => expect(getAnswers()).toHaveLength(1));
    await askAndFail("context_too_long", chat);
    await chat.user.type(getComposer(), "Not sent yet");

    await click(chat, "New conversation");

    expect(getQuestions()).toEqual([]);
    expect(getAnswers()).toEqual([]);
    expect(queryCard()).toBeNull();
    expect(screen.queryByRole("button", { name: "Regenerate" })).toBeNull();
    expect(getComposer().value).toBe("Not sent yet");
    expect(document.activeElement).toBe(getComposer());
  });

  it("is also what a request too large for Sahm's server says", async () => {
    const chat = await openChat();
    chat.fetch.mockResolvedValueOnce(
      Response.json({ error: "request_too_large" }, { status: 400 }),
    );

    await ask(chat);

    expect((await findCard()).textContent).toContain(
      "The conversation is too long for this model.",
    );
  });
});

describe("a declined question", () => {
  it("goes into the composer with Edit message, to be changed and sent in its place", async () => {
    const chat = await askAndFail("content_filtered");
    fix(chat);

    await click(chat, "Edit message");

    expect(getComposer().value).toBe(QUESTION);
    expect(document.activeElement).toBe(getComposer());
    expect(screen.getByText("Editing message")).toBeDefined();

    await chat.user.clear(getComposer());
    await ask(chat, "And of Sudan?");

    await waitFor(() => expect(getAnswers()).toEqual(["Cairo."]));
    expect(getQuestions()).toEqual(["And of Sudan?"]);
    expect(queryCard()).toBeNull();
  });

  it("goes back as it was typed, Markdown, HTML and line breaks and all", async () => {
    const typed = "# Why **this**?\nSee [1]\n\n```js\n  run()\n```\n<br>";
    const chat = await openChat();
    FAILURES.content_filtered(chat);
    await chat.user.click(getComposer());
    await chat.user.paste(typed);
    await chat.user.keyboard("{Enter}");
    await findCard();

    await click(chat, "Edit message");

    expect(getComposer().value).toBe(typed);
  });

  it("sets aside something already typed until the edit is over", async () => {
    const chat = await askAndFail("content_filtered");
    await chat.user.type(getComposer(), "Something else");

    await click(chat, "Edit message");
    expect(getComposer().value).toBe(QUESTION);

    await click(chat, "Cancel");

    expect(getComposer().value).toBe("Something else");
    expect(queryCard()).not.toBeNull();
    expect(getQuestions()).toEqual([QUESTION]);
  });
});

/** The Edit button under the person's latest Message. */
const editLatest = ({ user }: Chat) =>
  user.click(screen.getAllByRole("button", { name: "Edit" }).at(-1)!);

describe("while the failed question is edited", () => {
  it.each(["provider_unavailable", "network", "unknown"] as const)(
    "Retry is hidden on the card for %s, until Cancel",
    async (code) => {
      const chat = await askAndFail(code);

      await editLatest(chat);
      expect(queryRetry()).toBeNull();

      await click(chat, "Cancel");
      expect(queryRetry()).not.toBeNull();
    },
  );

  it("New conversation ends the edit, giving the draft back", async () => {
    const chat = await askAndFail("context_too_long");
    await chat.user.type(getComposer(), "Not sent yet");
    await editLatest(chat);

    await click(chat, "New conversation");

    expect(getQuestions()).toEqual([]);
    expect(screen.queryByText("Editing message")).toBeNull();
    expect(getComposer().value).toBe("Not sent yet");
  });
});

/** What the browser says about its connection, and the event it fires. */
const setOnline = (isOnline: boolean) => {
  vi.spyOn(navigator, "onLine", "get").mockReturnValue(isOnline);
  act(() => {
    window.dispatchEvent(new Event(isOnline ? "online" : "offline"));
  });
};

describe("being offline", () => {
  it("disables Retry until the person is back online", async () => {
    const chat = await openChat();
    setOnline(false);
    await askAndFail("network", chat);
    expect(queryRetry()).toHaveProperty("disabled", true);

    setOnline(true);

    expect(queryRetry()).toHaveProperty("disabled", false);
    fix(chat);
    await click(chat, "Retry");
    await expectAnswered();
  });
});

describe("a rate limit", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // What Testing Library looks for, to move the clock while it waits.
    vi.stubGlobal("jest", {
      advanceTimersByTime: (milliseconds: number) =>
        vi.advanceTimersByTime(milliseconds),
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  /** Opens the chat, whose clock only the test moves. */
  const openTimedChat = async (locale = "en") => {
    const chat = await openChat(locale);

    return {
      ...chat,
      user: userEvent.setup({
        advanceTimers: (milliseconds) => vi.advanceTimersByTime(milliseconds),
      }),
    };
  };

  /** Asks, and gets a rate limit that says to wait this long. */
  const askAndWait = async (seconds: number, chat?: Chat) => {
    const opened = chat ?? (await openTimedChat());
    refuse(429, { "retry-after": String(seconds) })(opened);
    await ask(opened);
    await findCard();

    return opened;
  };

  const wait = async (seconds: number) => {
    // One second at a time, as each tick sets up the next.
    for (let passed = 0; passed < seconds; passed += 1) {
      await act(() => vi.advanceTimersByTimeAsync(1000));
    }
  };

  const getCountdown = () => screen.queryByRole("timer")?.textContent;
  const countRequests = ({ server }: Chat) => server.provider.requests.length;

  it("counts down, then asks again by itself", async () => {
    const chat = await askAndWait(3);
    expect(getCountdown()).toBe("Retrying in 3s…");
    fix(chat);

    await wait(1);
    expect(getCountdown()).toBe("Retrying in 2s…");
    await wait(1);
    expect(getCountdown()).toBe("Retrying in 1s…");
    expect(countRequests(chat)).toBe(1);

    await wait(1);

    await expectAnswered();
    expect(countRequests(chat)).toBe(2);
  });

  /** Lets the automatic retry happen, and fail the same way. */
  const waitOutAndFailAgain = async (chat: Chat) => {
    await wait(3);
    await waitFor(() => expect(getCountdown()).toBe("Try again in 3s."));
    expect(countRequests(chat)).toBe(2);
  };

  it("asks again by itself only once", async () => {
    const chat = await askAndWait(3);

    await waitOutAndFailAgain(chat);

    expect(getActions(queryCard()!)).toEqual(["Retry now"]);
    await wait(10);
    expect(countRequests(chat)).toBe(2);
    expect(getCountdown()).toBeUndefined();
  });

  it("asks again by itself for the next question too", async () => {
    const chat = await askAndWait(3);
    await waitOutAndFailAgain(chat);

    await ask(chat, "Something else");

    await waitFor(() => expect(getCountdown()).toBe("Retrying in 3s…"));
  });

  it.each([
    ["en", "Retrying in 3s…"],
    ["ar", "ستُعاد المحاولة خلال 3 ث…"],
  ])("isolates the seconds from the words in %s", async (locale, text) => {
    const timed = await openTimedChat(locale);

    await askAndWait(3, timed);

    expect(getCountdown()).toBe(text);
    expect(screen.getByRole("timer").querySelector("bdi")?.textContent).toBe(
      "3",
    );
  });

  it("waits up to a minute by itself", async () => {
    await askAndWait(60);

    expect(getCountdown()).toBe("Retrying in 60s…");
  });

  it("doesn't ask again by itself when the wait is over a minute", async () => {
    const chat = await askAndWait(61);

    expect(getCountdown()).toBe("Try again in 61s.");
    expect(getActions(queryCard()!)).toEqual(["Retry now"]);
    await wait(61);

    expect(countRequests(chat)).toBe(1);
    expect(queryCard()?.textContent).toContain("Too many requests.");
  });

  it("can be retried now, and then doesn't ask a second time", async () => {
    const chat = await askAndWait(30);
    fix(chat);

    await click(chat, "Retry now");

    await expectAnswered();
    await wait(30);
    expect(countRequests(chat)).toBe(2);
  });

  it("no longer asks again once Stop is clicked", async () => {
    const chat = await askAndWait(3);

    await click(chat, "Stop");

    expect(getCountdown()).toBe("Try again in 3s.");
    expect(getActions(queryCard()!)).toEqual(["Retry now"]);
    expect(document.activeElement).toBe(getComposer());
    await wait(10);
    expect(countRequests(chat)).toBe(1);
  });

  it("no longer asks again once a new Message is sent", async () => {
    const chat = await askAndWait(3);
    fix(chat);

    await ask(chat, "Something else");
    await waitFor(() => expect(getAnswers()).toEqual(["Cairo."]));
    await wait(10);

    expect(countRequests(chat)).toBe(2);
    expect(getQuestions()).toEqual([QUESTION, "Something else"]);
  });

  it("no longer asks again once the person has left", async () => {
    const chat = await askAndWait(3);

    cleanup();
    await wait(10);

    expect(countRequests(chat)).toBe(1);
  });

  it("no longer asks again once the question is being edited, even after Cancel", async () => {
    const chat = await askAndWait(3);

    await click(chat, "Edit");

    expect(getActions(queryCard()!)).toEqual([]);
    expect(getCountdown()).toBe("Try again in 3s.");
    await wait(10);
    await click(chat, "Cancel");

    expect(getActions(queryCard()!)).toEqual(["Retry now"]);
    expect(countRequests(chat)).toBe(1);
  });

  it("shows no error when the automatic retry is stopped mid-Answer", async () => {
    const chat = await askAndWait(3);
    fix(chat);
    chat.server.provider.answerWith("Cairo", " is it.");
    chat.server.provider.holdBefore((sentText) => sentText !== "");
    await wait(3);
    await waitFor(() => expect(getAnswers()).toEqual(["Cairo"]));

    await click(chat, "Stop");

    expect(await screen.findByText("Stopped")).toBeDefined();
    expect(queryCard()).toBeNull();
  });
});
