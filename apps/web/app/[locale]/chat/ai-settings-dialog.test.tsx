// @vitest-environment jsdom
/** The AI settings dialog and Demo mode badge on the chat screen. */
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { GOOD_API_KEY } from "../../api/provider-stand-in";
import ChatPage from "./page";

const STORAGE_KEY = "sahm.ai-settings.v1";

const savedSettings = (settings: unknown) =>
  JSON.stringify({ state: { settings }, version: 0 });

const openChat = async (locale: "en" | "ar" = "en") => {
  const server = createChatTestServer();
  const fetch = vi.fn(server.fetch);
  vi.stubGlobal("fetch", fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, fetch, user: userEvent.setup() };
};

const getSettingsButton = (locale: "en" | "ar" = "en") =>
  screen.getByRole("button", {
    name: locale === "en" ? "AI settings" : "إعدادات الذكاء الاصطناعي",
  });

const queryDialog = () => screen.queryByRole("dialog");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
  document.documentElement.removeAttribute("data-mascot-off");
});

describe("first visit and closing the dialog", () => {
  it("opens by itself on a first visit, and Try demo mode remembers the choice", async () => {
    const { user } = await openChat();

    expect(
      await screen.findByRole("dialog", { name: "AI settings" }),
    ).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Try demo mode" }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(document.activeElement).toBe(getSettingsButton());
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).toEqual(
      expect.objectContaining({
        state: { settings: { mode: "demo" }, mascotEnabled: true },
      }),
    );

    // Reload: the dialog does not come back.
    cleanup();
    await openChat();
    expect(queryDialog()).toBeNull();
  });

  it("treats closing the dialog on a first visit as choosing Demo mode", async () => {
    const { user } = await openChat();
    await screen.findByRole("dialog");

    await user.click(screen.getByRole("button", { name: "Close" }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(document.activeElement).toBe(getSettingsButton());
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).toEqual(
      expect.objectContaining({
        state: { settings: { mode: "demo" }, mascotEnabled: true },
      }),
    );

    cleanup();
    await openChat();
    expect(queryDialog()).toBeNull();
  });

  it("opens again when saved settings are broken", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{ broken json");

    await openChat();

    expect(
      await screen.findByRole("dialog", { name: "AI settings" }),
    ).toBeDefined();
  });

  it("does not flash on server HTML or cause a hydration error on a first visit", async () => {
    const server = createChatTestServer();
    vi.stubGlobal("fetch", server.fetch);
    const page = await ChatPage({ params: Promise.resolve({ locale: "en" }) });
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(page);

    // Server HTML has no dialog open.
    expect(container.querySelector('[role="dialog"]')).toBeNull();

    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error");
    const root = await act(async () =>
      hydrateRoot(container, page, { onRecoverableError }),
    );

    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog", { name: "AI settings" })).toBeDefined();
    act(() => root.unmount());
    container.remove();
  });

  it("does not open on a returning Demo mode visit", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));

    await openChat();

    expect(queryDialog()).toBeNull();
  });
});

describe("dialog controls and client-side key check", () => {
  it("shows the Provider selector from the allowlist, Get a key link, notice, and show/hide toggle", async () => {
    const { user } = await openChat();
    await screen.findByRole("dialog");

    const providerSelect = screen.getByLabelText<HTMLSelectElement>("Provider");
    expect(providerSelect.value).toBe("google");
    expect([...providerSelect.options].map((option) => option.text)).toEqual([
      "Google",
      "OpenAI",
      "Anthropic",
    ]);

    const keyLink = screen.getByRole<HTMLAnchorElement>("link", {
      name: "Get a key",
    });
    expect(keyLink.href).toBe("https://aistudio.google.com/apikey");
    expect(keyLink.target).toBe("_blank");
    expect(keyLink.rel).toContain("noopener");

    expect(
      screen.getByText(
        "Your key is saved only in this browser, for this demo. It is sent to our server with each message only to forward your request to the provider. It is never stored or logged there. Use a key with a spending limit, and remove it when you're done.",
      ),
    ).toBeDefined();

    const keyField = screen.getByLabelText<HTMLInputElement>("Google API key");
    expect(keyField.type).toBe("password");

    await user.type(keyField, "AIzaSyTest123");
    await user.click(screen.getByRole("button", { name: "Show API key" }));
    expect(keyField.type).toBe("text");

    await user.click(screen.getByRole("button", { name: "Hide API key" }));
    expect(keyField.type).toBe("password");
  });

  it("shows the Arabic controls, notice and link on /ar/chat", async () => {
    const { user } = await openChat("ar");
    await screen.findByRole("dialog", { name: "إعدادات الذكاء الاصطناعي" });

    expect(screen.getByLabelText("المزوّد")).toBeDefined();
    expect(
      screen.getByRole<HTMLAnchorElement>("link", { name: "احصل على مفتاح" })
        .href,
    ).toBe("https://aistudio.google.com/apikey");
    expect(
      screen.getByText(
        "يُحفظ مفتاحك في هذا المتصفح فقط، لهذا العرض التجريبي. يُرسل إلى خادمنا مع كل رسالة فقط لتمرير طلبك إلى المزوّد، ولا يُخزَّن أو يُسجَّل هناك أبدًا. استخدم مفتاحًا بحد إنفاق، وأزله عند الانتهاء.",
      ),
    ).toBeDefined();
    expect(
      screen.getByRole("button", { name: "جرّب الوضع التجريبي" }),
    ).toBeDefined();

    const keyField = screen.getByLabelText<HTMLInputElement>(
      "مفتاح API من Google",
    );
    await user.click(screen.getByRole("button", { name: "إظهار مفتاح API" }));
    expect(keyField.type).toBe("text");
    await user.click(screen.getByRole("button", { name: "إخفاء مفتاح API" }));
    expect(keyField.type).toBe("password");

    expect(screen.getByRole("button", { name: "إغلاق" })).toBeDefined();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it.each([
    ["en", "Google API key"],
    ["ar", "مفتاح API من Google"],
  ] as const)(
    "isolates the Provider's name in the key field's label in %s",
    async (locale, label) => {
      await openChat(locale);
      await screen.findByRole("dialog");

      const [fieldLabel] =
        screen.getByLabelText<HTMLInputElement>(label).labels ?? [];

      expect(fieldLabel?.textContent).toBe(label);
      expect(fieldLabel?.querySelector("bdi")?.textContent).toBe("Google");
    },
  );

  it.each([
    ["contains spaces", "AIza bad key"],
    ["clearly belongs to OpenAI", "sk-proj-1234567890"],
    ["clearly belongs to Anthropic", "sk-ant-api03-1234567890"],
  ])("rejects a key that %s before calling the server", async (_, badKey) => {
    const { fetch, user } = await openChat();
    await screen.findByRole("dialog");

    const keyField = screen.getByLabelText("Google API key");
    await user.type(keyField, badKey);
    await user.click(screen.getByRole("button", { name: "Save and start" }));

    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("Your API key was rejected.");
    expect(keyField.getAttribute("aria-invalid")).toBe("true");
    expect(keyField.getAttribute("aria-describedby")).toBe(alert.id);
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("reopening, masking, keeping, and removing the key", () => {
  const savedLive = {
    mode: "live" as const,
    provider: "google" as const,
    apiKey: GOOD_API_KEY,
    model: "gemini-4-neon",
    effort: "high" as const,
  };

  it("shows the saved key masked without exposing it, and saves without re-pasting", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings(savedLive));
    const { fetch, user } = await openChat();

    await user.click(getSettingsButton());
    await screen.findByRole("dialog");

    const keyField = screen.getByLabelText<HTMLInputElement>("Google API key");
    expect(keyField.value).toBe("");
    expect(keyField.placeholder).toBe("••••••••-key");
    expect(document.body.textContent).toContain("••••••••-key");
    expect(document.body.innerHTML).not.toContain(GOOD_API_KEY);

    const saveButton = screen.getByRole<HTMLButtonElement>("button", {
      name: "Save and start",
    });
    expect(saveButton.disabled).toBe(false);

    await user.click(saveButton);

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(fetch).not.toHaveBeenCalled();
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).toEqual(
      expect.objectContaining({
        state: { settings: savedLive, mascotEnabled: true },
      }),
    );
  });

  it("keeps Model and Effort when saving a replacement key", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      savedSettings({ ...savedLive, apiKey: "the-old-key" }),
    );
    const { user } = await openChat();

    await user.click(getSettingsButton());
    await user.type(screen.getByLabelText("Google API key"), GOOD_API_KEY);
    await user.click(screen.getByRole("button", { name: "Save and start" }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).toEqual(
      expect.objectContaining({
        state: { settings: savedLive, mascotEnabled: true },
      }),
    );
  });

  it("asks for the new Provider's key, keeping the old settings until it passes", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings(savedLive));
    const { user } = await openChat();
    const getSaved = () =>
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null").state
        .settings;

    await user.click(getSettingsButton());
    await user.selectOptions(screen.getByLabelText("Provider"), "openai");

    const keyField = screen.getByLabelText<HTMLInputElement>("OpenAI API key");
    expect(keyField.value).toBe("");
    expect(keyField.placeholder).toBe("");
    expect(document.body.textContent).not.toContain("••••••••");
    const saveButton = screen.getByRole<HTMLButtonElement>("button", {
      name: "Save and start",
    });
    expect(saveButton.disabled).toBe(true);

    await user.type(keyField, "a-wrong-key");
    await user.click(saveButton);
    await screen.findByRole("alert");
    expect(getSaved()).toEqual(savedLive);

    await user.clear(keyField);
    await user.type(keyField, GOOD_API_KEY);
    await user.click(saveButton);

    await waitFor(() => expect(queryDialog()).toBeNull());
    // The Model has to be one of the new Provider's; Effort is any Provider's.
    expect(getSaved()).toEqual({
      mode: "live",
      provider: "openai",
      apiKey: GOOD_API_KEY,
      model: "gpt-6-luna",
      effort: "high",
    });
  });

  it("removes the key, returns to Demo mode, and keeps the Conversation", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings(savedLive));
    const { server, user } = await openChat();
    server.provider.answerWith("Live answer.");

    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Hello{Enter}",
    );
    await waitFor(() =>
      expect(screen.getByRole("article", { name: "Answer" }).textContent).toBe(
        "Live answer.",
      ),
    );

    await user.click(getSettingsButton());
    expect(screen.queryByRole("button", { name: "Try demo mode" })).toBeNull();
    await user.click(screen.getByRole("button", { name: "Remove key" }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(document.activeElement).toBe(getSettingsButton());
    expect(
      JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null"),
    ).toEqual(
      expect.objectContaining({
        state: { settings: { mode: "demo" }, mascotEnabled: true },
      }),
    );
    expect(window.localStorage.getItem(STORAGE_KEY)).not.toContain(
      GOOD_API_KEY,
    );
    // The Conversation is kept.
    expect(screen.getByRole("article", { name: "Answer" }).textContent).toBe(
      "Live answer.",
    );
  });
});

describe("Demo mode badge and Connect a real AI buttons", () => {
  it("shows the badge and both Connect a real AI buttons in Demo mode, and hides them in Live mode", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    const { user } = await openChat();

    // Header badge and button appear in Demo mode.
    expect(screen.getByText("Demo mode")).toBeDefined();
    const headerConnect = screen.getByRole("button", {
      name: "Connect a real AI",
    });

    // Clicking the header button opens the dialog, and closing returns focus to it.
    await user.click(headerConnect);
    expect(
      await screen.findByRole("dialog", { name: "AI settings" }),
    ).toBeDefined();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(queryDialog()).toBeNull());
    await waitFor(() => expect(document.activeElement).toBe(headerConnect));

    // Ask a free-text question to get a sample Answer with the sample note.
    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "How do I solve a quadratic equation?{Enter}",
    );
    await waitFor(() => expect(screen.getByRole("note")).toBeDefined());

    // Now there are two "Connect a real AI" buttons: header + sample note.
    const connectButtons = screen.getAllByRole("button", {
      name: "Connect a real AI",
    });
    expect(connectButtons).toHaveLength(2);

    // Clicking the sample note button opens the dialog; saving a key hides the badge and both buttons.
    await user.click(connectButtons[1]!);
    await screen.findByRole("dialog");
    await user.type(screen.getByLabelText("Google API key"), GOOD_API_KEY);
    await user.click(screen.getByRole("button", { name: "Save and start" }));

    await waitFor(() => expect(queryDialog()).toBeNull());
    expect(document.activeElement).toBe(getSettingsButton());
    expect(screen.queryByText("Demo mode")).toBeNull();
    expect(
      screen.queryAllByRole("button", { name: "Connect a real AI" }),
    ).toEqual([]);
  });

  it("shows the Demo mode badge and Connect button in Arabic on /ar/chat", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    await openChat("ar");

    expect(screen.getByText("الوضع التجريبي")).toBeDefined();
    expect(
      screen.getByRole("button", { name: "اربط ذكاءً اصطناعيًا حقيقيًا" }),
    ).toBeDefined();
  });

  it("does not render the Demo mode badge in server HTML before settings load", async () => {
    const page = await ChatPage({ params: Promise.resolve({ locale: "en" }) });
    const html = renderToString(page);

    expect(html).not.toContain("Demo mode");
    expect(html).not.toContain("Connect a real AI");
  });
});

// The Mascot is hidden until its art lands (#112); these show the placeholder.
describe("the Mascot switch", () => {
  beforeEach(() => {
    vi.stubEnv("SHOW_PLACEHOLDER_MASCOT", "1");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const getMascot = () => document.querySelector("[data-mascot]");

  it("hides the Mascot at once, and it stays off after a reload", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    const { user } = await openChat();
    expect(getMascot()).not.toBeNull();

    await user.click(getSettingsButton());
    const toggle = screen.getByRole("switch", { name: "Mascot" });
    expect(toggle.getAttribute("aria-checked")).toBe("true");
    expect(
      screen.getByText("A small hoopoe on the message box that reacts to you."),
    ).toBeDefined();
    await user.click(toggle);

    expect(getMascot()).toBeNull();

    cleanup();
    await openChat();
    expect(getMascot()).toBeNull();
  });

  it("is named and described in Arabic on /ar/chat", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    const { user } = await openChat("ar");

    await user.click(getSettingsButton("ar"));

    expect(screen.getByRole("switch", { name: "الهدهد" })).toBeDefined();
    expect(
      screen.getByText("هدهد صغير فوق مربع الكتابة يتفاعل معك."),
    ).toBeDefined();
  });

  it("is in the server's HTML, before any script has run", async () => {
    const page = await ChatPage({ params: Promise.resolve({ locale: "en" }) });

    expect(renderToString(page)).toContain("data-mascot=");
  });

  // The page's CSS hides the Mascot under this mark until React has the setting.
  it("keeps the mark on <html> in step with the switch", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    const { user } = await openChat();
    const isMarkedOff = () =>
      document.documentElement.hasAttribute("data-mascot-off");
    await user.click(getSettingsButton());
    const toggle = screen.getByRole("switch", { name: "Mascot" });

    await user.click(toggle);
    expect(isMarkedOff()).toBe(true);
    expect(getMascot()).toBeNull();

    await user.click(toggle);
    expect(isMarkedOff()).toBe(false);
    expect(getMascot()).not.toBeNull();
  });
});
