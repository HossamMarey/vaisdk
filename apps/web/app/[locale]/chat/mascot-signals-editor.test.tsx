// @vitest-environment jsdom
/** What the composer's editor tells the Mascot, once it has taken over. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ChatScreen } from "@/modules/chat";
import { createMascotSignals } from "@/modules/mascot";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import { saveDemoSettings } from "./saved-settings";
import { stubEditorLayout } from "./stub-editor-layout";

// The other tests type in the plain box; this one needs the real editor.
vi.unmock("@/modules/chat/services/load-composer-editor.service");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

describe("the Mascot's signals from the composer's editor", () => {
  it("say the person is typing, and which way the caret's line goes", async () => {
    saveDemoSettings();
    stubEditorLayout();
    vi.stubGlobal("fetch", createChatTestServer().fetch);
    const signals = createMascotSignals();
    render(<ChatScreen locale="en" mascotSignals={signals} />);
    const user = userEvent.setup();
    await waitFor(
      () => expect(document.querySelector(".ProseMirror")).not.toBeNull(),
      { timeout: 10_000 },
    );

    await user.click(screen.getByRole("textbox", { name: "Message" }));
    await user.paste("حدثني عن الهدهد");

    expect(signals.read()).toMatchObject({
      isFocused: true,
      isEmpty: false,
      isTyping: true,
      direction: "rtl",
    });
  }, 30_000);
});
