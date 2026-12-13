// @vitest-environment jsdom
/** Telling the Mascot of the composer costs the composer no render. */
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/common/components/ui/tooltip";
import {
  createMascotSignals,
  Mascot,
  type MascotSignals,
} from "@/modules/mascot";

import type { ComposerDraft } from "../types/composer-draft.interface";
import { Composer } from "./composer";

const composerRenders = vi.hoisted(() => ({ count: 0 }));

// The composer calls this once each time it renders, and nothing else does.
vi.mock("../hooks/use-prompt-history", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../hooks/use-prompt-history")>();

  return {
    usePromptHistory: (
      ...options: Parameters<typeof actual.usePromptHistory>
    ) => {
      composerRenders.count++;

      return actual.usePromptHistory(...options);
    },
  };
});

/** A channel that takes everything in and tells nothing: publishing is off. */
const silentSignals = (): MascotSignals => ({
  read: createMascotSignals().read,
  subscribe: () => () => {},
  setFocused: () => {},
  setEmpty: () => {},
  setCaret: () => {},
  setConversation: () => {},
  noteTyping: () => {},
  send: () => {},
  flip: () => {},
});

const composer = (signals: MascotSignals) => (
  <Composer
    label="Message"
    placeholder="Ask"
    sendLabel="Send"
    queueLabel="Queue"
    stopLabel="Stop"
    isAnswering={false}
    draftRef={createRef<ComposerDraft>()}
    mascot={signals}
    topEdge={<Mascot signals={signals} />}
    getPrompts={() => []}
    onSend={() => {}}
    onStop={() => {}}
  />
);

/**
 * How often the composer renders while the person types, pauses, moves the
 * caret and leaves, with the Mascot on its top edge. Much of that changes no
 * draft, so a composer that listened to the channel would render for it.
 */
const countRenders = async (signals: MascotSignals) => {
  const user = userEvent.setup();
  composerRenders.count = 0;
  render(<TooltipProvider>{composer(signals)}</TooltipProvider>);

  await user.type(
    screen.getByRole("textbox", { name: "Message" }),
    "Hello{Shift>}{Enter}{/Shift}هدهد",
  );
  // Long enough for the typing to be over.
  await act(() => new Promise((resolve) => setTimeout(resolve, 1100)));
  await user.keyboard("{ArrowUp}{Home}");
  await user.tab();
  cleanup();

  return composerRenders.count;
};

afterEach(cleanup);

describe("the composer", () => {
  it("renders no more for telling the Mascot than with publishing off", async () => {
    const signals = createMascotSignals();
    const heard = vi.fn();
    signals.subscribe(heard);

    const silent = await countRenders(silentSignals());
    const telling = await countRenders(signals);

    // The Mascot was told of the typing, the pause and the leaving.
    expect(heard.mock.calls.map(([name]) => name)).toEqual(
      expect.arrayContaining(["isTyping", "direction", "isFocused"]),
    );
    expect(silent).toBeGreaterThan(10);
    expect(telling).toBe(silent);
  });

  it("says where the caret is in the plain box, as it moves", async () => {
    // jsdom lays nothing out: here each character is 10 wide in a box of 100.
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const before = this.previousSibling?.textContent ?? "";

        return this.hasAttribute("data-caret-marker")
          ? new DOMRect(before.length * 10, 0, 0, 20)
          : new DOMRect(0, 0, 100, 20);
      },
    );
    const signals = createMascotSignals();
    const user = userEvent.setup();
    render(<TooltipProvider>{composer(signals)}</TooltipProvider>);

    await user.type(screen.getByRole("textbox", { name: "Message" }), "Hoopoe");
    expect(signals.read().caretX).toBe(0.6);

    await user.keyboard("{Home}");
    expect(signals.read().caretX).toBe(0);

    await user.keyboard("{ArrowRight}{ArrowRight}");
    expect(signals.read().caretX).toBe(0.2);
    vi.restoreAllMocks();
  });

  it("says it has focus if the person was there before React was", async () => {
    const signals = createMascotSignals();
    const ui = <TooltipProvider>{composer(signals)}</TooltipProvider>;
    const container = document.body.appendChild(document.createElement("div"));
    container.innerHTML = renderToString(ui);
    container.querySelector("textarea")?.focus();

    const root = await act(async () => hydrateRoot(container, ui));

    expect(signals.read().isFocused).toBe(true);
    await act(async () => root.unmount());
    container.remove();
  });
});
