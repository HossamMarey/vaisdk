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
