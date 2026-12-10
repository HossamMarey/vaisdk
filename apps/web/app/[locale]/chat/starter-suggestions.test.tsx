// @vitest-environment jsdom
/** Starter suggestions on the chat screen, answered by the real chat route. */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";

vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({
      svg: "<svg><text>Diagram</text></svg>",
    }),
  },
}));

const ENGLISH_PROMPTS = [
  "Compare React Server Components and Client Components in a table, with a code example",
  "Explain the quadratic formula and solve 2x² − 4x − 6 = 0 step by step",
  "Draw a flowchart of how an LLM answer streams from server to browser",
  "Show Egypt's population over the last 5 decades as a chart",
] as const;

const ARABIC_PROMPTS = [
  "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر",
  "اكتب دالة TypeScript لعكس نص عربي وإنجليزي مختلط واشرحها",
] as const;

/** One distinctive phrase from each Scripted answer, in the same order. */
const EXPECTED_ANSWERS = [
  [ENGLISH_PROMPTS[0], "Server Components", "Read more in the React docs"],
  [
    ENGLISH_PROMPTS[1],
    "quadratic formula",
    "So the solutions are $x = 3$ and $x = -1$.",
  ],
  [
    ENGLISH_PROMPTS[2],
    "What travels over the network",
    "Using server-sent events",
  ],
  [ENGLISH_PROMPTS[3], "38.9 million", "Population, total"],
  [ARABIC_PROMPTS[0], "useActionState", "Suspense"],
  [ARABIC_PROMPTS[1], "Intl.Segmenter", "التفاصيل في توثيق MDN."],
] as const;

const STORAGE_KEY = "sahm.ai-settings.v1";
const DEMO_SETTINGS = JSON.stringify({
  state: { settings: { mode: "demo" } },
  version: 0,
});

const renderChat = async (
  locale: "en" | "ar" = "en",
  options?: Parameters<typeof createChatTestServer>[0],
) => {
  window.localStorage.setItem(STORAGE_KEY, DEMO_SETTINGS);
  const server = createChatTestServer(options);
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));

  return { server, user: userEvent.setup() };
};

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("Starter suggestions", () => {
  it("shows all six prompts above the composer in /en/chat with English first and per-prompt lang and dir", async () => {
    await renderChat("en");

    const region = screen.getByRole("region", { name: "Starter suggestions" });
    const buttons = within(region).getAllByRole("button");
    const composer = screen.getByRole("textbox", { name: "Message" });

    expect(buttons.map((button) => button.textContent)).toEqual([
      ...ENGLISH_PROMPTS,
      ...ARABIC_PROMPTS,
    ]);
    expect(region.compareDocumentPosition(composer)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );

    for (const button of buttons.slice(0, 4)) {
      expect(button.getAttribute("lang")).toBe("en");
      expect(button.getAttribute("dir")).toBe("ltr");
    }
    for (const button of buttons.slice(4)) {
      expect(button.getAttribute("lang")).toBe("ar");
      expect(button.getAttribute("dir")).toBe("rtl");
    }
  });

  it("puts Arabic prompts first in /ar/chat, keeping each prompt in its own language and direction", async () => {
    await renderChat("ar");

    const region = screen.getByRole("region", { name: "اقتراحات للبدء" });
    const buttons = within(region).getAllByRole("button");

    expect(buttons.map((button) => button.textContent)).toEqual([
      ...ARABIC_PROMPTS,
      ...ENGLISH_PROMPTS,
    ]);

    for (const button of buttons.slice(0, 2)) {
      expect(button.getAttribute("lang")).toBe("ar");
      expect(button.getAttribute("dir")).toBe("rtl");
    }
    for (const button of buttons.slice(2)) {
      expect(button.getAttribute("lang")).toBe("en");
      expect(button.getAttribute("dir")).toBe("ltr");
    }
  });

  it.each(EXPECTED_ANSWERS)(
    "clicking %j sends its exact prompt and plays its own Scripted answer with no sample note",
    async (prompt, snippet, ending) => {
      const { user } = await renderChat("en");

      await user.click(screen.getByRole("button", { name: prompt }));

      expect(
        screen.queryByRole("region", { name: "Starter suggestions" }),
      ).toBeNull();
      expect(screen.getByRole("article", { name: "You" }).textContent).toBe(
        prompt,
      );
      await waitFor(() => {
        const answer = screen.getByRole("article", { name: "Answer" });
        expect(answer.textContent).toContain(snippet);
        expect(answer.textContent).toContain(ending);
      });
      expect(screen.queryByRole("note")).toBeNull();
    },
  );

  it("disappears while an Answer streams and stays gone if stopped before any text arrives", async () => {
    const { server, user } = await renderChat("en");
    server.holdBefore((next) => next.type === "start");

    await user.click(screen.getByRole("button", { name: ENGLISH_PROMPTS[1] }));

    expect(
      screen.queryByRole("region", { name: "Starter suggestions" }),
    ).toBeNull();
    expect(screen.getByRole("status").textContent).toContain("Answering…");

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Send" })).toBeDefined(),
    );
    expect(
      screen.queryByRole("region", { name: "Starter suggestions" }),
    ).toBeNull();
  });

  it("disappears when the person sends a Message from the composer", async () => {
    const { server, user } = await renderChat("en");
    server.holdBefore((next) => next.type === "start");

    await user.type(
      screen.getByRole("textbox", { name: "Message" }),
      "Hello{Enter}",
    );

    expect(
      screen.queryByRole("region", { name: "Starter suggestions" }),
    ).toBeNull();
  });

  it.each(["{Enter}", " "])(
    "sends a suggestion by keyboard (%j) and moves focus to the composer",
    async (key) => {
      const { user } = await renderChat("en");
      const button = screen.getByRole("button", { name: ENGLISH_PROMPTS[3] });

      button.focus();
      await user.keyboard(key);

      expect(
        screen.queryByRole("region", { name: "Starter suggestions" }),
      ).toBeNull();
      expect(document.activeElement).toBe(
        screen.getByRole("textbox", { name: "Message" }),
      );
      await waitFor(() =>
        expect(
          screen.getByRole("article", { name: "Answer" }).textContent,
        ).toContain("38.9 million"),
      );
      expect(screen.queryByRole("note")).toBeNull();
    },
  );
});
