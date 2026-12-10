// @vitest-environment jsdom
/** Choosing the Provider, on the chat screen with the real routes behind it. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { GOOD_API_KEY } from "../../api/provider-stand-in";
import ChatPage from "./page";

const STORAGE_KEY = "sahm.ai-settings.v1";

type User = ReturnType<typeof userEvent.setup>;

const openChat = async (locale = "en") => {
  const server = createChatTestServer();
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

const queryDialog = () => screen.queryByRole("dialog");
const openDialog = (user: User) =>
  user.click(screen.getByRole("button", { name: "AI settings" }));
const getProviderField = () =>
  screen.getByRole<HTMLSelectElement>("combobox", { name: "Provider" });
const chooseProvider = (user: User, name: string) =>
  user.selectOptions(getProviderField(), screen.getByRole("option", { name }));
const getKeyField = (provider: string) =>
  screen.getByLabelText<HTMLInputElement>(`${provider} API key`);
const save = (user: User) =>
  user.click(screen.getByRole("button", { name: "Save and start" }));

/** Opens the dialog, chooses a Provider and asks to save a key for it. */
const submitKey = async (user: User, provider: string, key: string) => {
  if (!queryDialog()) {
    await openDialog(user);
  }
  await chooseProvider(user, provider);
  await user.clear(getKeyField(provider));
  await user.type(getKeyField(provider), key);
  await save(user);
};

const saveGoodKey = async (user: User, provider: string) => {
  await submitKey(user, provider, GOOD_API_KEY);
  await waitFor(() => expect(queryDialog()).toBeNull());
};

const ask = (user: User) =>
  user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "What is the capital of Egypt?{Enter}",
  );
const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);

const getHostsAsked = (server: ReturnType<typeof createChatTestServer>) => [
  ...new Set(server.provider.requests.map(({ url }) => url.host)),
];

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe.each([
  ["OpenAI", "api.openai.com"],
  ["Anthropic", "api.anthropic.com"],
])("with %s chosen in the dialog", (provider, host) => {
  it("saves a good key, and a question gets a streamed Answer", async () => {
    const { server, user } = await openChat();
    server.provider.answerWith("Cairo ", "is the capital.");
    server.provider.holdBefore((sentText) => sentText !== "");

    await saveGoodKey(user, provider);
    await ask(user);

    await waitFor(() => expect(getAnswers()).toEqual(["Cairo "]));
    server.provider.release();
    await waitFor(() =>
      expect(getAnswers()).toEqual(["Cairo is the capital."]),
    );
    expect(getHostsAsked(server)).toEqual([host]);
  });

  it("stops, keeping what arrived and ending the call", async () => {
    const { server, user } = await openChat();
    server.provider.answerWith("Cairo ", "is the capital.");
    server.provider.holdBefore((sentText) => sentText !== "");
    await saveGoodKey(user, provider);
    await ask(user);
    await waitFor(() => expect(getAnswers()).toEqual(["Cairo "]));

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() => expect(server.provider.isCallAborted()).toBe(true));
    expect(getAnswers()).toEqual(["Cairo "]);
  });

  it("says a bad key was rejected, and saves nothing", async () => {
    const { server, user } = await openChat();

    await submitKey(user, provider, "a-wrong-key");

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Your API key was rejected.",
    );
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(getHostsAsked(server)).toEqual([host]);
  });

  it("is still chosen when the dialog opens again", async () => {
    const { user } = await openChat();
    await saveGoodKey(user, provider);

    await openDialog(user);

    expect(getProviderField().selectedOptions[0]?.textContent).toBe(provider);
  });
});

describe("changing the Provider in the dialog", () => {
  it("empties the key field, so a key never goes to another company", async () => {
    const { server, user } = await openChat();
    await openDialog(user);
    await user.type(getKeyField("Google"), GOOD_API_KEY);

    await chooseProvider(user, "OpenAI");

    expect(getKeyField("OpenAI").value).toBe("");
    expect(server.provider.requests).toEqual([]);
  });

  it("forgets why the other Provider's key failed", async () => {
    const { user } = await openChat();
    await submitKey(user, "OpenAI", "a-wrong-key");
    await screen.findByRole("alert");

    await chooseProvider(user, "Anthropic");

    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("ends a check that is still running", async () => {
    const { server, user } = await openChat();
    server.provider.hang();
    await submitKey(user, "OpenAI", GOOD_API_KEY);
    await waitFor(() => expect(server.provider.requests).toHaveLength(1));

    await chooseProvider(user, "Anthropic");

    expect(server.provider.isCallAborted()).toBe(true);
    expect(screen.queryByRole("status")).toBeNull();
    expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
  });

  it("keeps the saved settings until the new key works", async () => {
    const { server, user } = await openChat();
    await saveGoodKey(user, "OpenAI");

    await submitKey(user, "Anthropic", "a-wrong-key");
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Close" }));
    await ask(user);

    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(server.provider.requests.at(-1)?.url.host).toBe("api.openai.com");
  });
});

describe("the Provider choice", () => {
  it("is named in Arabic in the Arabic UI", async () => {
    const { user } = await openChat("ar");

    await user.click(
      screen.getByRole("button", { name: "إعدادات الذكاء الاصطناعي" }),
    );

    expect(screen.getByRole("combobox", { name: "المزوّد" })).toBeDefined();
  });
});
