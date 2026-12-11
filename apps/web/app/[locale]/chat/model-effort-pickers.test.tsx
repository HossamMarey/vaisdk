// @vitest-environment jsdom
/** Model and Effort pickers by the composer, with the real routes behind them. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PROVIDERS } from "@sahm/shared";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { GOOD_API_KEY } from "../../api/provider-stand-in";
import ChatPage from "./page";

const STORAGE_KEY = "sahm.ai-settings.v1";

const savedSettings = (settings: unknown) =>
  JSON.stringify({ state: { settings }, version: 0 });

const savedGoogleLive = (overrides: Record<string, unknown> = {}) =>
  savedSettings({
    mode: "live",
    provider: "google",
    apiKey: GOOD_API_KEY,
    model: "gemini-3.5-flash-lite",
    effort: "medium",
    ...overrides,
  });

const openChat = async (
  server = createChatTestServer(),
  locale: "en" | "ar" = "en",
) => {
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

const ask = (user: ReturnType<typeof userEvent.setup>, text = "Hello") =>
  user.type(screen.getByRole("textbox", { name: "Message" }), `${text}{Enter}`);

const getAnswers = () =>
  screen
    .queryAllByRole("article", { name: "Answer" })
    .map((article) => article.textContent);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

describe("visibility of Model and Effort pickers", () => {
  it("hides both pickers in Demo mode and in server HTML before settings load", async () => {
    const page = await ChatPage({ params: Promise.resolve({ locale: "en" }) });
    const html = renderToString(page);

    expect(html).not.toContain("Gemini 3.5 Flash-Lite");

    window.localStorage.setItem(STORAGE_KEY, savedSettings({ mode: "demo" }));
    await openChat();

    expect(screen.queryByRole("button", { name: /^Model:/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Effort:/ })).toBeNull();
  });
});

describe("choosing a Model in Live mode", () => {
  it("lists only the current Provider's Models, sends the chosen Model, and survives a reload", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { server, user } = await openChat();

    const trigger = screen.getByRole("button", {
      name: "Model: Gemini 3.5 Flash-Lite",
    });
    await user.click(trigger);

    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Gemini 3.1 Flash-Lite",
      "Gemini 3.5 Flash-Lite",
      "Gemini 4 Hydrogen",
      "Gemini 4 Neon",
    ]);

    await user.click(
      screen.getByRole("menuitemradio", { name: "Gemini 4 Neon" }),
    );

    expect(
      screen.getByRole("button", { name: "Model: Gemini 4 Neon" }),
    ).toBeDefined();

    await ask(user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(server.provider.requests.at(-1)?.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );

    // Reload: the chosen Model is still selected and sent.
    cleanup();
    const reloaded = await openChat();
    expect(
      screen.getByRole("button", { name: "Model: Gemini 4 Neon" }),
    ).toBeDefined();

    await ask(reloaded.user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(reloaded.server.provider.requests.at(-1)?.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );
  });
});

describe("choosing Effort in Live mode", () => {
  it("lists Low, Medium and High, sends the chosen Effort, and survives a reload", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { server, user } = await openChat();

    const trigger = screen.getByRole("button", { name: "Effort: Medium" });
    await user.click(trigger);

    const items = screen.getAllByRole("menuitemradio");
    expect(items.map((item) => item.textContent)).toEqual([
      "Low",
      "Medium",
      "High",
    ]);

    await user.click(screen.getByRole("menuitemradio", { name: "High" }));

    expect(screen.getByRole("button", { name: "Effort: High" })).toBeDefined();

    await ask(user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(server.provider.requests.at(-1)?.body).toHaveProperty(
      "generationConfig.thinkingConfig.thinkingLevel",
      "high",
    );

    // Reload: High Effort is still selected and sent.
    cleanup();
    const reloaded = await openChat();
    expect(screen.getByRole("button", { name: "Effort: High" })).toBeDefined();

    await ask(reloaded.user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
    expect(reloaded.server.provider.requests.at(-1)?.body).toHaveProperty(
      "generationConfig.thinkingConfig.thinkingLevel",
      "high",
    );
  });

  it("hides Effort when the chosen Model does not reason, and omits reasoning on the request", async () => {
    const model = PROVIDERS.google.models[0] as { isReasoning: boolean };
    const isReasoningBefore = model.isReasoning;
    model.isReasoning = false;

    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        savedGoogleLive({ model: "gemini-3.1-flash-lite" }),
      );
      const { server, user } = await openChat();

      expect(
        screen.getByRole("button", { name: "Model: Gemini 3.1 Flash-Lite" }),
      ).toBeDefined();
      expect(screen.queryByRole("button", { name: /^Effort:/ })).toBeNull();

      await ask(user);
      await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));
      expect(server.provider.requests.at(-1)?.body).not.toHaveProperty(
        "generationConfig.thinkingConfig",
      );
    } finally {
      model.isReasoning = isReasoningBefore;
    }
  });

  it("applies Model and Effort changes to the next Message without disturbing a streaming Answer", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { server, user } = await openChat();
    server.provider.answerWith("First ", "answer.");
    server.provider.holdBefore((sentText) => sentText !== "");

    await ask(user, "First question");
    await waitFor(() => expect(getAnswers()).toEqual(["First"]));

    // Change both Model and Effort mid-stream.
    await user.click(
      screen.getByRole("button", { name: "Model: Gemini 3.5 Flash-Lite" }),
    );
    await user.click(
      screen.getByRole("menuitemradio", { name: "Gemini 4 Neon" }),
    );
    await user.click(screen.getByRole("button", { name: "Effort: Medium" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Low" }));

    // The in-flight stream finishes undisturbed.
    expect(server.provider.isCallAborted()).toBe(false);
    server.provider.release();
    await waitFor(() => expect(getAnswers()).toEqual(["First answer."]));

    // The next Message uses the new Model and Effort.
    server.provider.answerWith("Second answer.");
    await ask(user, "Second question");
    await waitFor(() =>
      expect(getAnswers()).toEqual(["First answer.", "Second answer."]),
    );

    const lastRequest = server.provider.requests.at(-1);
    expect(lastRequest?.url.pathname).toBe(
      "/v1beta/models/gemini-4-neon:streamGenerateContent",
    );
    expect(lastRequest?.body).toHaveProperty(
      "generationConfig.thinkingConfig.thinkingLevel",
      "low",
    );
  });
});

describe("opening AI settings from the Model menu and switching Provider", () => {
  it("opens AI settings from the menu, and switching Provider leaves a Model that belongs to it", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      savedGoogleLive({ model: "gemini-4-neon" }),
    );
    const { server, user } = await openChat();

    await user.click(
      screen.getByRole("button", { name: "Model: Gemini 4 Neon" }),
    );
    await user.click(screen.getByRole("menuitem", { name: "AI settings" }));

    expect(
      await screen.findByRole("dialog", { name: "AI settings" }),
    ).toBeDefined();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Provider" }),
      "openai",
    );
    await user.type(screen.getByLabelText("OpenAI API key"), GOOD_API_KEY);
    await user.click(screen.getByRole("button", { name: "Save and start" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

    const trigger = screen.getByRole("button", { name: "Model: GPT-6 Luna" });
    await user.click(trigger);

    expect(
      screen.getAllByRole("menuitemradio").map((item) => item.textContent),
    ).toEqual(["GPT-6 Luna", "GPT-6.1 Terra", "GPT-6.2 Sol"]);

    await user.click(
      screen.getByRole("menuitemradio", { name: "GPT-6.2 Sol" }),
    );
    await user.click(screen.getByRole("button", { name: "Effort: Medium" }));
    await user.click(screen.getByRole("menuitemradio", { name: "High" }));

    await ask(user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));

    const lastRequest = server.provider.requests.at(-1);
    expect(lastRequest?.url.host).toBe("api.openai.com");
    expect(lastRequest?.body).toMatchObject({
      model: "gpt-6.2-sol",
      reasoning: { effort: "high" },
    });
  });

  it("sends the chosen Effort to Anthropic as output_config.effort", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      savedSettings({
        mode: "live",
        provider: "anthropic",
        apiKey: GOOD_API_KEY,
        model: "claude-haiku-5-5",
        effort: "medium",
      }),
    );
    const { server, user } = await openChat();

    await user.click(screen.getByRole("button", { name: "Effort: Medium" }));
    await user.click(screen.getByRole("menuitemradio", { name: "Low" }));

    await ask(user);
    await waitFor(() => expect(getAnswers()).toEqual(["A real Answer."]));

    const lastRequest = server.provider.requests.at(-1);
    expect(lastRequest?.url.host).toBe("api.anthropic.com");
    expect(lastRequest?.body).toHaveProperty("output_config.effort", "low");
  });
});

describe("keyboard access and Arabic UI", () => {
  it("operates both pickers by keyboard", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { user } = await openChat();

    const modelTrigger = screen.getByRole("button", {
      name: "Model: Gemini 3.5 Flash-Lite",
    });
    modelTrigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeDefined();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(
      screen.getByRole("button", { name: "Model: Gemini 4 Hydrogen" }),
    ).toBeDefined();

    const effortTrigger = screen.getByRole("button", {
      name: "Effort: Medium",
    });
    effortTrigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeDefined();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(screen.getByRole("button", { name: "Effort: High" })).toBeDefined();
  });

  it("names both pickers and their options in Arabic on /ar/chat", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { user } = await openChat(createChatTestServer(), "ar");

    const modelTrigger = screen.getByRole("button", {
      name: "النموذج: Gemini 3.5 Flash-Lite",
    });
    await user.click(modelTrigger);
    // The Provider's name is isolated from the heading around it.
    const providerName = screen.getByText("Google", { selector: "bdi" });
    expect(providerName.parentElement?.textContent).toBe("نماذج Google");
    expect(
      screen.getByRole("menuitem", { name: "إعدادات الذكاء الاصطناعي" }),
    ).toBeDefined();
    await user.keyboard("{Escape}");

    const effortTrigger = screen.getByRole("button", {
      name: "الجهد: متوسط",
    });
    await user.click(effortTrigger);
    expect(
      screen.getAllByRole("menuitemradio").map((item) => item.textContent),
    ).toEqual(["منخفض", "متوسط", "عالٍ"]);

    await user.click(screen.getByRole("menuitemradio", { name: "عالٍ" }));
    expect(screen.getByRole("button", { name: "الجهد: عالٍ" })).toBeDefined();
  });

  it("operates both pickers by keyboard in Arabic on /ar/chat", async () => {
    window.localStorage.setItem(STORAGE_KEY, savedGoogleLive());
    const { user } = await openChat(createChatTestServer(), "ar");

    const modelTrigger = screen.getByRole("button", {
      name: "النموذج: Gemini 3.5 Flash-Lite",
    });
    modelTrigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeDefined();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(
      screen.getByRole("button", { name: "النموذج: Gemini 4 Hydrogen" }),
    ).toBeDefined();

    const effortTrigger = screen.getByRole("button", {
      name: "الجهد: متوسط",
    });
    effortTrigger.focus();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("menu")).toBeDefined();
    await user.keyboard("{ArrowDown}{ArrowDown}{Enter}");

    expect(screen.getByRole("button", { name: "الجهد: عالٍ" })).toBeDefined();
  });
});
