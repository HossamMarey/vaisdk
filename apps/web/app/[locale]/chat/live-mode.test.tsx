// @vitest-environment jsdom
/** The chat screen in Live mode, with the real routes behind it. */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { GOOD_API_KEY } from "../../api/provider-stand-in";
import ChatPage from "./page";

const STORAGE_KEY = "sahm.ai-settings.v1";
const QUESTION = "Explain the quadratic formula";
/** The last words of its Scripted answer. */
const DEMO_ANSWER_END = "So the solutions are $x = 3$ and $x = -1$.";

type User = ReturnType<typeof userEvent.setup>;

/** Opens the chat page. Calling it again after `cleanup` is a reload. */
const openChat = async (server = createChatTestServer(), locale = "en") => {
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

const getComposer = () =>
  screen.getByRole<HTMLTextAreaElement>("textbox", { name: "Message" });
const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);

const ask = (user: User, text = QUESTION) =>
  user.type(getComposer(), `${text}{Enter}`);

const getSettingsButton = () =>
  screen.getByRole("button", { name: "AI settings" });
const queryDialog = () => screen.queryByRole("dialog");
const getKeyField = () =>
  screen.getByLabelText<HTMLInputElement>("Google API key");

/** Opens the dialog, types a key and asks to save it. */
const submitKey = async (user: User, key: string) => {
  if (!queryDialog()) {
    await user.click(getSettingsButton());
  }
  await user.clear(getKeyField());
  await user.type(getKeyField(), key);
  await user.click(screen.getByRole("button", { name: "Save and start" }));
};

const saveGoodKey = async (user: User) => {
  await submitKey(user, GOOD_API_KEY);
  await waitFor(() => expect(queryDialog()).toBeNull());
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("saving an API key", () => {
  it("closes the dialog, and the next question gets a real Answer", async () => {
    const { server, user } = await openChat();
    server.provider.answerWith("A real Answer ", "from Google.");

    await saveGoodKey(user);
    await ask(user);

    await waitFor(() =>
      expect(getAnswers()).toEqual(["A real Answer from Google."]),
    );
  });
});

/** Asks in a fresh page, and says whether Google or the replay answered. */
const askAfterReload = async () => {
  cleanup();
  const { server, user } = await openChat();
  server.provider.answerWith("Live.");
  if (queryDialog()) {
    await user.keyboard("{Escape}");
  }

  await ask(user);

  await waitFor(() => expect(getAnswers()[0]).toBeTruthy());
  return server.provider.requests.length > 0 ? "live" : "demo";
};

describe("a key that doesn't work", () => {
  it("shows why in the dialog, keeps the text and saves nothing", async () => {
    const { user } = await openChat();

    await submitKey(user, "a-wrong-key");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your API key was rejected.",
    );
    expect(queryDialog()).not.toBeNull();
    expect(getKeyField().value).toBe("a-wrong-key");
    expect(getKeyField().type).toBe("password");
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(await askAfterReload()).toBe("demo");
  });

  it("never shows a key that a header couldn't carry to anyone", async () => {
    const { fetch, user } = await openChat();

    await submitKey(user, "مفتاح");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your API key was rejected.",
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it("says so when Google is having trouble", async () => {
    const { server, user } = await openChat();
    server.provider.respondWith(503, { error: { message: "Overloaded" } });

    await submitKey(user, GOOD_API_KEY);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "The provider is having trouble. Try again.",
    );
    expect(document.body.textContent).not.toContain("Overloaded");
  });

  it("says so when the person is offline", async () => {
    const { fetch, user } = await openChat();
    fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));

    await submitKey(user, GOOD_API_KEY);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "You're offline. Check your connection and try again.",
    );
  });

  it("leaves a key that works in place", async () => {
    const { server, user } = await openChat();
    await saveGoodKey(user);

    await submitKey(user, "a-wrong-key");
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await ask(user);

    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(server.provider.requests.at(-1)?.headers.get("x-goog-api-key")).toBe(
      GOOD_API_KEY,
    );
  });
});

describe("cancelling a key check", () => {
  it("shows the check running, and Cancel ends it with the text kept", async () => {
    const { server, user } = await openChat();
    server.provider.hang();

    await submitKey(user, GOOD_API_KEY);
    expect(screen.getByRole("status").textContent).toBe("Checking your key…");
    await waitFor(() => expect(server.provider.requests).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "Cancel" }));

    expect(server.provider.isCallAborted()).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(getKeyField().value).toBe(GOOD_API_KEY);
    expect(document.activeElement).toBe(getKeyField());
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("happens too when the key is edited, so what's saved is what's shown", async () => {
    const { server, user } = await openChat();
    server.provider.hang();
    await submitKey(user, GOOD_API_KEY);
    await waitFor(() => expect(server.provider.requests).toHaveLength(1));

    await user.type(getKeyField(), "x");

    expect(server.provider.isCallAborted()).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(getKeyField().value).toBe(`${GOOD_API_KEY}x`);
    expect(document.activeElement).toBe(getKeyField());
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("happens too when the dialog is closed", async () => {
    const { server, user } = await openChat();
    server.provider.hang();
    await submitKey(user, GOOD_API_KEY);
    await waitFor(() => expect(server.provider.requests).toHaveLength(1));

    await user.keyboard("{Escape}");

    expect(queryDialog()).toBeNull();
    expect(server.provider.isCallAborted()).toBe(true);
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain(
      GOOD_API_KEY,
    );
  });
});

describe("saved AI settings", () => {
  it("survive a reload", async () => {
    const { user } = await openChat();
    await saveGoodKey(user);

    expect(await askAfterReload()).toBe("live");
  });

  it("aren't there until a key is saved: the chat is in Demo mode", async () => {
    const { server, fetch, user } = await openChat();
    await user.click(screen.getByRole("button", { name: "Try demo mode" }));

    await ask(user);

    await waitFor(() => expect(getAnswers()[0]).toContain(DEMO_ANSWER_END));
    expect(server.provider.requests).toEqual([]);
    const [, init] = fetch.mock.calls[0]!;
    expect(new Headers(init?.headers).has("x-sahm-api-key")).toBe(false);
  });

  const saved = (settings: unknown) =>
    JSON.stringify({ state: { settings }, version: 0 });
  const live = {
    mode: "live",
    provider: "google",
    apiKey: GOOD_API_KEY,
    model: "gemini-3.5-flash-lite",
    effort: "medium",
  };

  it("are used when what's saved is sound", async () => {
    window.localStorage.setItem(STORAGE_KEY, saved(live));

    expect(await askAfterReload()).toBe("live");
  });

  it.each([
    ["isn't JSON", "{ nonsense"],
    ["is another shape", JSON.stringify(["nonsense"])],
    ["is empty", JSON.stringify(null)],
    ["has no key", saved({ ...live, apiKey: undefined })],
    ["names an unknown Provider", saved({ ...live, provider: "acme" })],
    ["names a Model that's gone", saved({ ...live, model: "gemini-0" })],
    ["has an unknown mode", saved({ ...live, mode: "turbo" })],
  ])("are dropped when what's saved %s", async (_, value) => {
    window.localStorage.setItem(STORAGE_KEY, value);

    expect(await askAfterReload()).toBe("demo");
  });

  it("work until a reload when the browser blocks storage", async () => {
    const blocked = () => {
      throw new DOMException("Blocked", "SecurityError");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
    const { user } = await openChat();

    await saveGoodKey(user);
    await ask(user);

    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(await askAfterReload()).toBe("demo");
  });

  it("don't cause a hydration error: the server's HTML can't know them", async () => {
    window.localStorage.setItem(STORAGE_KEY, saved(live));
    const server = createChatTestServer();
    vi.stubGlobal("fetch", server.fetch);
    const page = await ChatPage({ params: Promise.resolve({ locale: "en" }) });
    const container = document.body.appendChild(document.createElement("div"));
    // What the server sends: rendered with nothing read from the browser.
    container.innerHTML = renderToString(page);
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error");

    const root = await act(async () =>
      hydrateRoot(container, page, { onRecoverableError }),
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    act(() => root.unmount());
    container.remove();
  });
});

describe("chatting in Live mode", () => {
  /** Saves a key, asks, and holds Google after "Cairo". */
  const startAnswer = async () => {
    const chat = await openChat();
    chat.server.provider.answerWith("Cairo ", "is the capital.");
    chat.server.provider.holdBefore((sentText) => sentText !== "");
    await saveGoodKey(chat.user);
    await ask(chat.user, "What is the capital of Egypt?");
    await waitFor(() => expect(getAnswers()[0]).toContain("Cairo"));

    return chat;
  };

  it("streams the Answer piece by piece", async () => {
    const { server } = await startAnswer();

    expect(getAnswers()).toEqual(["Cairo "]);
    server.provider.release();

    await waitFor(() =>
      expect(getAnswers()).toEqual(["Cairo is the capital."]),
    );
  });

  it("stops, keeping what arrived and ending the call to Google", async () => {
    const { server, user } = await startAnswer();

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() => expect(server.provider.isCallAborted()).toBe(true));
    expect(getAnswers()).toEqual(["Cairo "]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("regenerates and copies the Answer", async () => {
    const { server, user } = await startAnswer();
    server.provider.release();
    await waitFor(() =>
      expect(getAnswers()).toEqual(["Cairo is the capital."]),
    );
    server.provider.answerWith("It's Cairo.");

    await user.click(await screen.findByRole("button", { name: "Regenerate" }));
    await waitFor(() => expect(getAnswers()).toEqual(["It's Cairo."]));
    await user.click(await screen.findByRole("button", { name: "Copy" }));

    expect(await navigator.clipboard.readText()).toBe("It's Cairo.");
  });

  it("continues a Conversation begun in Demo mode, Tool calls and all", async () => {
    const { server, user } = await openChat();
    await user.click(screen.getByRole("button", { name: "Try demo mode" }));
    await ask(user, "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر");
    await screen.findByRole("button", { name: "Regenerate" });
    expect(screen.getByRole("list", { name: "Sources" })).toBeDefined();

    await saveGoodKey(user);
    // The Conversation is still there.
    expect(getAnswers()).toHaveLength(1);
    await ask(user, "Tell me more");

    await waitFor(() => expect(getAnswers()[1]).toBe("A real Answer."));
    const { contents } = server.provider.requests.at(-1)?.body as {
      contents: { role: string; parts: Record<string, unknown>[] }[];
    };
    expect(contents.map(({ role }) => role)).toEqual(["user", "model", "user"]);
    expect(contents.flatMap(({ parts }) => parts.flatMap(Object.keys))).toEqual(
      ["text", "text", "text"],
    );
  });

  it("shows the error without Google's words when the call fails, and Retry recovers", async () => {
    // The server logs the failure's code.
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { server, user } = await openChat();
    await saveGoodKey(user);
    server.provider.respondWith(500, {
      error: { code: 500, message: "Internal detail", status: "INTERNAL" },
    });

    await ask(user);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "The provider is having trouble.RetrySwitch provider",
    );
    expect(document.body.textContent).not.toContain("Internal detail");

    server.provider.recover();
    await user.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
  });
});

describe("the AI settings dialog", () => {
  it("works by keyboard and returns focus to the settings button", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ state: { settings: { mode: "demo" } }, version: 0 }),
    );
    const { user } = await openChat();

    getSettingsButton().focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("dialog", { name: "AI settings" })).toBeDefined();
    getKeyField().focus();
    await user.keyboard(`${GOOD_API_KEY}{Enter}`);

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(document.activeElement).toBe(getSettingsButton());
  });

  it("doesn't show the saved key", async () => {
    const { user } = await openChat();
    await saveGoodKey(user);

    await user.click(getSettingsButton());

    expect(getKeyField().value).toBe("");
    expect(document.body.innerHTML).not.toContain(GOOD_API_KEY);
  });

  it("is in Arabic in the Arabic UI", async () => {
    const { user } = await openChat(createChatTestServer(), "ar");

    await user.type(
      screen.getByLabelText("مفتاح API من Google"),
      "a-wrong-key",
    );
    await user.click(screen.getByRole("button", { name: "احفظ وابدأ" }));

    expect((await screen.findByRole("alert")).textContent).toBe(
      "تم رفض مفتاح API.",
    );
    expect(screen.getByRole("button", { name: "إغلاق" })).toBeDefined();
  });
});
