// @vitest-environment jsdom
/** Switching the UI locale with the composer's editor in place. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveDemoSettings } from "./saved-settings";

// The other tests type in the plain box; this one needs the real editor.
vi.unmock("@/modules/chat/services/load-composer-editor.service");

const readLines = () =>
  Array.from(document.querySelectorAll(".ProseMirror > p"), (line) => [
    line.getAttribute("dir"),
    line.getAttribute("lang"),
  ]);

beforeEach(() => {
  saveDemoSettings();
  // jsdom has no layout, which ProseMirror asks about as it follows the cursor.
  const noRects = () => [] as unknown as DOMRectList;
  Range.prototype.getClientRects = noRects;
  Range.prototype.getBoundingClientRect = () => new DOMRect();
  Object.assign(Text.prototype, { getClientRects: noRects });
  document.elementFromPoint = () => null;
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
  document.documentElement.removeAttribute("lang");
  document.documentElement.removeAttribute("dir");
});

describe("the composer's editor after a language switch", () => {
  it("gives its lines the directions of the new UI locale at once", async () => {
    window.history.replaceState(null, "", "/en/chat");
    vi.stubGlobal("fetch", createChatTestServer().fetch);
    render(await ChatPage({ params: Promise.resolve({ locale: "en" }) }));
    const user = userEvent.setup();
    await waitFor(
      () => expect(document.querySelector(".ProseMirror")).not.toBeNull(),
      { timeout: 10_000 },
    );
    // An empty line, a line with no letters, and one that isn't clear yet.
    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.paste("\n123\nok");
    expect(readLines()).toEqual(Array(3).fill(["ltr", "en"]));

    await user.click(screen.getByRole("button", { name: /العربية/ }));

    expect(readLines()).toEqual(Array(3).fill(["rtl", "ar"]));

    await user.click(screen.getByRole("button", { name: /English/ }));

    expect(readLines()).toEqual(Array(3).fill(["ltr", "en"]));
  }, 30_000);
});
