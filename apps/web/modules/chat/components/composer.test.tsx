// @vitest-environment jsdom
/** Telling the Mascot of the composer costs the composer no render. */
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, Profiler, useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";

import { TooltipProvider } from "@/common/components/ui/tooltip";
import { createMascotSignals, type MascotSignals } from "@/modules/mascot";

import type { ComposerDraft } from "../types/composer-draft.interface";
import { Composer } from "./composer";

const TEXT = "Hello هدهد{Shift>}{Enter}{/Shift}again";

/**
 * A subscriber at its most expensive: it keeps each change in React state of
 * its own, so it renders again for every one.
 */
const Subscriber = ({ signals }: { signals: MascotSignals }) => {
  const [heard, setHeard] = useState(0);

  useEffect(
    () => signals.subscribe(() => setHeard((count) => count + 1)),
    [signals],
  );

  return <output>{heard}</output>;
};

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
    getPrompts={() => []}
    onSend={() => {}}
    onStop={() => {}}
  />
);

/** How often the composer rendered while `TEXT` was typed into it. */
const countRenders = async (hasSubscriber: boolean) => {
  const signals = createMascotSignals();
  const user = userEvent.setup();
  let renders = 0;
  render(
    <TooltipProvider>
      {hasSubscriber ? <Subscriber signals={signals} /> : null}
      <Profiler id="composer" onRender={() => renders++}>
        {composer(signals)}
      </Profiler>
    </TooltipProvider>,
  );

  await user.type(screen.getByRole("textbox", { name: "Message" }), TEXT);
  const heard = Number(screen.queryByRole("status")?.textContent ?? 0);
  cleanup();

  return { renders, heard };
};

afterEach(cleanup);

describe("the composer", () => {
  it("renders no more with a Mascot subscriber than without one", async () => {
    const alone = await countRenders(false);
    const heard = await countRenders(true);

    // The subscriber was told of the typing, or the test proves nothing.
    expect(heard.heard).toBeGreaterThan(10);
    expect(alone.renders).toBeGreaterThan(10);
    expect(heard.renders).toBe(alone.renders);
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
