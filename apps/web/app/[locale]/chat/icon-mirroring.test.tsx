// @vitest-environment jsdom
/** Icons that point somewhere mirror in Arabic; icons that don't, stay as drawn. */
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createChatTestServer } from "../../api/chat/chat-test-server";
import ChatPage from "./page";
import { saveLiveSettings } from "./saved-settings";

const REACT_19_PROMPT = "ابحث عن أحدث مميزات React 19 ولخصها مع المصادر";

const MIRRORED = "rtl:-scale-x-100";

/** Icons that point along the reading direction. */
const DIRECTIONAL = ["send-horizontal", "arrow-up-right", "list-plus"];

/** Icons that mean the same thing facing either way. */
const NON_DIRECTIONAL = [
  "check",
  "copy",
  "globe",
  "paperclip",
  "x",
  "search",
  "pencil",
  "refresh-cw",
  "chevron-down",
  "arrow-down",
];

/** The icons on the page, by the name lucide gives each (`arrow-up-right`). */
const iconsNamed = (names: string[]) =>
  [...document.body.querySelectorAll("svg")].filter((svg) =>
    names.some((name) => svg.classList.contains(`lucide-${name}`)),
  );

const nameOf = (svg: Element) =>
  [...svg.classList].find((name) => name.startsWith("lucide-"));

beforeEach(() => saveLiveSettings());

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

/** Every icon on the page now: mirrored if directional, not if the other kind. */
const checkIcons = (seen: Set<string | undefined>) => {
  for (const icon of iconsNamed(DIRECTIONAL)) {
    seen.add(nameOf(icon));
    expect(icon.getAttribute("class"), nameOf(icon)).toContain(MIRRORED);
  }
  for (const icon of iconsNamed(NON_DIRECTIONAL)) {
    seen.add(nameOf(icon));
    expect(icon.getAttribute("class"), nameOf(icon)).not.toContain(MIRRORED);
  }
};

describe("icons in the Arabic chat screen", () => {
  it("mirrors the directional ones and leaves the others alone", async () => {
    vi.stubGlobal("fetch", createChatTestServer().fetch);
    render(await ChatPage({ params: Promise.resolve({ locale: "ar" }) }));
    const user = userEvent.setup();
    const seen = new Set<string | undefined>();

    // The starter suggestions and the Send button.
    checkIcons(seen);

    await user.type(
      screen.getByRole("textbox", { name: "الرسالة" }),
      `${REACT_19_PROMPT}{Enter}`,
    );
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "إيقاف" })).toBeNull(),
    );

    // An Answer with its Sources and actions.
    checkIcons(seen);

    expect(seen).toContain("lucide-send-horizontal");
    expect(seen).toContain("lucide-arrow-up-right");
    expect(seen).toContain("lucide-copy");
  });
});
