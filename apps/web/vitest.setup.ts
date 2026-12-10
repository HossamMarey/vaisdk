import { vi } from "vitest";

// jsdom can't run a rich editor faithfully (ADR 0008), so here the composer's
// editor never loads, and tests type in the plain box.
vi.mock("./modules/chat/services/load-composer-editor.service", () => ({
  loadComposerEditor: () => new Promise(() => {}),
}));
