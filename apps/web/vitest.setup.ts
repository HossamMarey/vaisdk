import { vi } from "vitest";

// jsdom can't run a rich editor faithfully (ADR 0008), so here the composer's
// editor never loads, and tests type in the plain box.
vi.mock("./modules/chat/services/load-composer-editor.service", () => ({
  loadComposerEditor: () => new Promise(() => {}),
}));

// jsdom has no layout, so it has no `ResizeObserver` either. This one never
// reports a size; following an Answer is tested in a real browser.
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

// Nor does it give anything a size, and the Conversation draws only the
// Messages that fit its scroll area. So that has a screen's height here, and
// each Message one of its own.
const getFakeHeight = (element: HTMLElement) => {
  if (element.hasAttribute("data-scroll-area")) {
    return 800;
  }

  return element.hasAttribute("data-message-id") ? 100 : 0;
};

if (typeof HTMLElement !== "undefined") {
  for (const property of ["clientHeight", "offsetHeight"]) {
    Object.defineProperty(HTMLElement.prototype, property, {
      configurable: true,
      get(this: HTMLElement) {
        return getFakeHeight(this);
      },
    });
  }
}

// `next/font/google` is compiled away by Next.js, which downloads the font and
// serves it from Sahm. Elsewhere it throws, so each loader here just records
// what it was asked for.
vi.mock("next/font/google", () => {
  const makeLoader = (family: string) =>
    vi.fn((options: { variable: string }) => ({
      className: `font-${family}`,
      variable: options.variable,
      style: { fontFamily: `'__${family}_abc123'` },
    }));

  return {
    IBM_Plex_Sans: makeLoader("IBM_Plex_Sans"),
    IBM_Plex_Sans_Arabic: makeLoader("IBM_Plex_Sans_Arabic"),
    JetBrains_Mono: makeLoader("JetBrains_Mono"),
  };
});
