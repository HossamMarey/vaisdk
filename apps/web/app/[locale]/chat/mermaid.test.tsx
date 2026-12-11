// @vitest-environment jsdom
/** Mermaid diagrams in Answers, streamed by the real chat route. */
import {
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { tokens } from "@sahm/brand/tokens";
import { LONG_ANSWER, type ScriptedAnswer } from "@sahm/shared/demo";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

const mermaidMocks = vi.hoisted(() => ({
  initialize: vi.fn(),
  render:
    vi.fn<
      (
        id: string,
        definition: string,
        container?: HTMLElement,
      ) => Promise<{ svg: string }>
    >(),
}));

vi.mock("mermaid", () => ({
  default: {
    initialize: mermaidMocks.initialize,
    render: mermaidMocks.render,
  },
}));

const LABELS = {
  en: { composer: "Message", answer: "Answer", copy: "Copy" },
  ar: { composer: "الرسالة", answer: "الإجابة", copy: "نسخ" },
};

type Options = Parameters<typeof createChatTestServer>[0];

const openChat = async (options?: Options, locale: "en" | "ar" = "en") => {
  const server = createChatTestServer(options);
  vi.stubGlobal("fetch", server.fetch);
  render(await ChatPage({ params: Promise.resolve({ locale }) }));
  const user = userEvent.setup();
  const ask = (text: string) =>
    user.type(
      screen.getByRole("textbox", { name: LABELS[locale].composer }),
      `${text}{Enter}`,
    );
  const getAnswer = () =>
    screen.getByRole("article", { name: LABELS[locale].answer });
  const waitForEnd = () =>
    screen.findByRole(
      "button",
      { name: LABELS[locale].copy },
      { timeout: 10_000 },
    );

  return { server, user, ask, getAnswer, waitForEnd };
};

const answeringText = (text: string): Options => ({
  chooseAnswer: () => ({
    answer: {
      id: "mermaid-test-answer",
      language: "en",
      prompt: "Go",
      keywords: ["go"],
      steps: [{ type: "text", text }],
    } satisfies ScriptedAnswer,
    isExactMatch: true,
  }),
});

beforeEach(() => {
  saveDemoSettings();
  mermaidMocks.initialize.mockReset();
  mermaidMocks.render.mockReset();
  mermaidMocks.render.mockResolvedValue({
    svg: '<svg role="graphics-document"><text>Flow</text></svg>',
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.classList.remove("dark");
});

describe("Mermaid diagrams on the chat screen", () => {
  it("holds a placeholder while streaming, then renders in strict mode with Brand tokens", async () => {
    const diagram = "flowchart TD\n  A[Start] --> B[End]";
    const { server, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(`\`\`\`mermaid\n${diagram}\n\`\`\``),
    );
    server.holdBefore((_, sentText) => sentText.includes("A[Start]"));

    await ask("Go");

    const placeholder = await within(getAnswer()).findByRole("status", {
      name: "Rendering diagram…",
    });
    expect(placeholder).toBeDefined();
    expect(getAnswer().querySelector("pre")).toBeNull();
    expect(mermaidMocks.render).not.toHaveBeenCalled();

    server.release();
    await waitForEnd();

    const figure = await within(getAnswer()).findByRole("figure", {
      name: "Diagram",
    });
    expect(figure.getAttribute("dir")).toBe("ltr");
    expect(figure.getAttribute("lang")).toBe("en");
    expect(figure.querySelector("svg")).not.toBeNull();
    expect(figure.textContent).toContain("Flow");

    expect(mermaidMocks.initialize).toHaveBeenCalledWith(
      expect.objectContaining({
        startOnLoad: false,
        securityLevel: "strict",
        suppressErrorRendering: true,
        theme: "base",
        themeVariables: expect.objectContaining({
          darkMode: false,
          primaryColor: tokens.colors.accent,
          primaryTextColor: tokens.colors["on-surface"],
          primaryBorderColor: tokens.colors.primary,
          lineColor: tokens.colors["on-surface-muted"],
          background: tokens.colors["surface-elevated"],
        }),
      }),
    );
    expect(mermaidMocks.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      diagram,
      expect.any(HTMLElement),
    );
  });

  it("draws off the page's layout, and takes the drawing board away after", async () => {
    let board: HTMLElement | undefined;
    mermaidMocks.render.mockImplementationOnce(
      (_id, _definition, container) => {
        board = container;

        return Promise.resolve({ svg: '<svg role="graphics-document"></svg>' });
      },
    );
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```mermaid\nflowchart TD\n  A --> B\n```"),
    );

    await ask("Go");
    await waitForEnd();
    await within(getAnswer()).findByRole("figure", { name: "Diagram" });

    // In the page's flow it would make the page taller while Mermaid draws.
    expect(board?.style.position).toBe("fixed");
    // Off the screen at the start of the line, so also in a right-to-left page.
    expect(board?.style.insetInlineStart).toBe("-100000px");
    expect(board?.isConnected).toBe(false);
  });

  it("takes the drawing board away when the diagram fails, too", async () => {
    let board: HTMLElement | undefined;
    mermaidMocks.render.mockImplementationOnce(
      (_id, _definition, container) => {
        board = container;

        return Promise.reject(new Error("Parse error"));
      },
    );
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```mermaid\nflowchart TD\n  A -->\n```"),
    );

    await ask("Go");
    await waitForEnd();
    await waitFor(() =>
      expect(getAnswer().querySelector("pre")).not.toBeNull(),
    );

    expect(board?.isConnected).toBe(false);
  });

  it("falls back to the code view on syntax error and removes stray Mermaid error nodes", async () => {
    const broken = "flowchart TD\n  A -->";
    mermaidMocks.render.mockImplementationOnce((id) => {
      const stray = document.createElement("div");
      stray.id = `d${id}`;
      stray.textContent = "Syntax error in text";
      document.body.appendChild(stray);
      return Promise.reject(new Error("Parse error"));
    });

    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(`\`\`\`mermaid\n${broken}\n\`\`\``),
    );

    await ask("Go");
    await waitForEnd();

    await waitFor(() =>
      expect(getAnswer().querySelector("pre")?.textContent).toBe(broken),
    );
    expect(within(getAnswer()).getByText("mermaid")).toBeDefined();
    expect(within(getAnswer()).queryByRole("figure")).toBeNull();
    expect(document.body.textContent).not.toContain("Syntax error in text");
  });

  it("falls back to the code view when cut off by Stop before the fence closes", async () => {
    const { server, user, ask, getAnswer } = await openChat(
      answeringText("```mermaid\nflowchart TD\n  A --> B\n```"),
    );
    server.holdBefore((_, sentText) => sentText.includes("flowchart TD"));

    await ask("Go");

    await within(getAnswer()).findByRole("status", {
      name: "Rendering diagram…",
    });

    await user.click(screen.getByRole("button", { name: "Stop" }));

    await waitFor(() =>
      expect(getAnswer().querySelector("pre")?.textContent).toContain(
        "flowchart TD",
      ),
    );
    expect(within(getAnswer()).queryByRole("figure")).toBeNull();
    expect(mermaidMocks.render).not.toHaveBeenCalled();
  });

  it("draws a quoted diagram once its fence closes, while the quote streams on", async () => {
    const { server, ask, getAnswer } = await openChat(
      answeringText(
        "> ```mermaid\n> flowchart TD\n>   A --> B\n> ```\n> That was the flow.",
      ),
    );
    server.holdBefore((_, sentText) => sentText.includes("That"));

    await ask("Go");

    await within(getAnswer()).findByRole("figure", { name: "Diagram" });
    expect(mermaidMocks.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      "flowchart TD\n  A --> B",
      expect.any(HTMLElement),
    );
    server.release();
  });

  it("falls back to the code view when Stop cuts off a quoted fence", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText("> ```mermaid\n> flowchart TD\n>   A --> B\n> ```"),
    );
    server.holdBefore((_, sentText) => sentText.includes("flowchart TD"));

    await ask("Go");
    await within(getAnswer()).findByRole("status", {
      name: "Rendering diagram…",
    });

    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    expect(getAnswer().querySelector("pre")?.textContent).toContain(
      "flowchart TD",
    );
    expect(mermaidMocks.render).not.toHaveBeenCalled();
  });

  it("draws the finished diagram of a list and keeps the code view for the one Stop cut off", async () => {
    const { server, user, ask, getAnswer, waitForEnd } = await openChat(
      answeringText(
        "- ~~~mermaid\n  flowchart TD\n  ~~~\n- ~~~mermaid\n  flowchart LR\n  ~~~",
      ),
    );
    server.holdBefore((_, sentText) => sentText.includes("flowchart LR"));

    await ask("Go");

    await within(getAnswer()).findByRole("figure", { name: "Diagram" });
    expect(
      within(getAnswer()).getByRole("status", { name: "Rendering diagram…" }),
    ).toBeDefined();

    await user.click(screen.getByRole("button", { name: "Stop" }));
    await waitForEnd();

    expect(
      within(getAnswer()).getByRole("figure", { name: "Diagram" }),
    ).toBeDefined();
    expect(getAnswer().querySelector("pre")?.textContent).toContain(
      "flowchart LR",
    );
    expect(mermaidMocks.render).toHaveBeenCalledTimes(1);
  });

  it("does not load Mermaid when an Answer contains no diagram", async () => {
    const { ask, waitForEnd } = await openChat(
      answeringText("Just a paragraph and ```ts\nconst x = 1;\n```"),
    );

    await ask("Go");
    await waitForEnd();

    expect(mermaidMocks.initialize).not.toHaveBeenCalled();
    expect(mermaidMocks.render).not.toHaveBeenCalled();
  });

  it("uses dark Brand tokens under .dark and updates when .dark is toggled", async () => {
    const diagram = "flowchart LR\n  A --> B";
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText(`\`\`\`mermaid\n${diagram}\n\`\`\``),
    );

    await ask("Go");
    await waitForEnd();

    await within(getAnswer()).findByRole("figure", { name: "Diagram" });
    expect(mermaidMocks.initialize).toHaveBeenLastCalledWith(
      expect.objectContaining({
        themeVariables: expect.objectContaining({
          darkMode: false,
          primaryColor: tokens.colors.accent,
          background: tokens.colors["surface-elevated"],
        }),
      }),
    );

    document.documentElement.classList.add("dark");

    await waitFor(() => {
      expect(mermaidMocks.initialize).toHaveBeenLastCalledWith(
        expect.objectContaining({
          themeVariables: expect.objectContaining({
            darkMode: true,
            primaryColor: tokens.colors["accent-dark"],
            primaryTextColor: tokens.colors["on-surface-dark"],
            primaryBorderColor: tokens.colors["primary-dark"],
            lineColor: tokens.colors["on-surface-muted-dark"],
            background: tokens.colors["surface-elevated-dark"],
          }),
        }),
      );
    });
  });

  it("uses Arabic labels in the Arabic UI while keeping the diagram an LTR island", async () => {
    const { server, ask, getAnswer, waitForEnd } = await openChat(
      answeringText("مخطط تدفق:\n\n```mermaid\nflowchart TD\n  A --> B\n```"),
      "ar",
    );
    server.holdBefore((_, sentText) => sentText.includes("flowchart TD"));

    await ask("ابدأ");

    const placeholder = await within(getAnswer()).findByRole("status", {
      name: "جارٍ رسم المخطط…",
    });
    expect(placeholder.getAttribute("dir")).toBe("rtl");
    expect(placeholder.getAttribute("lang")).toBe("ar");

    server.release();
    await waitForEnd();

    const figure = await within(getAnswer()).findByRole("figure", {
      name: "مخطط",
    });
    expect(figure.getAttribute("dir")).toBe("ltr");
    expect(figure.getAttribute("lang")).toBe("en");
  });

  it("shrinks a wide diagram only so far, so its labels stay readable", async () => {
    // As Mermaid writes it: the diagram's own width is the most it may take.
    mermaidMocks.render.mockResolvedValue({
      svg: '<svg width="100%" style="max-width: 1320px;"><text>Flow</text></svg>',
    });
    const { ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```mermaid\nflowchart LR\n  A --> B\n```"),
    );

    await ask("Go");
    await waitForEnd();

    const figure = await within(getAnswer()).findByRole("figure", {
      name: "Diagram",
    });
    // Three quarters of its own width; a narrower screen scrolls the rest.
    expect(figure.querySelector("svg")?.style.minWidth).toBe("990px");
  });

  it("draws the diagram in the space the placeholder held, so nothing below it moves", async () => {
    const { server, ask, getAnswer, waitForEnd } = await openChat(
      answeringText("```mermaid\nflowchart TD\n  A --> B\n```"),
    );
    server.holdBefore((_, sentText) => sentText.includes("flowchart TD"));
    // jsdom lays nothing out, so the classes that set a height stand for it.
    const heightClasses = (element: Element) =>
      Array.from(element.classList).filter((name) => /(^|-)h-/.test(name));

    await ask("Go");
    const placeholder = await within(getAnswer()).findByRole("status", {
      name: "Rendering diagram…",
    });

    expect(heightClasses(placeholder)).toEqual(["h-96"]);

    server.release();
    await waitForEnd();
    const figure = await within(getAnswer()).findByRole("figure", {
      name: "Diagram",
    });

    expect(heightClasses(figure)).toEqual(["h-96"]);
    // A taller diagram scrolls inside that space.
    expect(figure.classList).toContain("overflow-auto");
  });

  it("draws the Mermaid diagram in the long Scripted answer", async () => {
    const { ask, getAnswer, waitForEnd } = await openChat({
      chooseAnswer: () => ({ answer: LONG_ANSWER, isExactMatch: true }),
    });

    await ask("Go");
    await waitForEnd();

    const figure = await within(getAnswer()).findByRole("figure", {
      name: "Diagram",
    });
    expect(figure.querySelector("svg")).not.toBeNull();
    expect(mermaidMocks.render).toHaveBeenCalledWith(
      expect.stringMatching(/^mermaid-/),
      expect.stringContaining("flowchart LR"),
      expect.any(HTMLElement),
    );
  }, 30_000);
});
