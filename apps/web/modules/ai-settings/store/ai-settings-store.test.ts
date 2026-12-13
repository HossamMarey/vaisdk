// @vitest-environment jsdom
/** What the AI settings store keeps in the browser about the Mascot. */
import { afterEach, describe, expect, it } from "vitest";

import { AI_SETTINGS_STORAGE_KEY } from "../constants/ai-settings-storage.const";
import { createAiSettingsStore } from "./ai-settings-store";

const save = (state: unknown) =>
  window.localStorage.setItem(
    AI_SETTINGS_STORAGE_KEY,
    JSON.stringify({ state, version: 0 }),
  );

/** A store as a page load makes it, with what's saved read back. */
const load = async () => {
  const store = createAiSettingsStore();
  await store.persist.rehydrate();

  return store;
};

afterEach(() => {
  window.localStorage.clear();
});

describe("the Mascot setting", () => {
  it("is on for a first visit", async () => {
    const store = await load();

    expect(store.getState().mascotEnabled).toBe(true);
  });

  it("is on for settings saved before it existed, which still load", async () => {
    save({ settings: { mode: "demo" } });

    const store = await load();

    expect(store.getState().mascotEnabled).toBe(true);
    expect(store.getState().settings).toEqual({ mode: "demo" });
  });

  it("stays off after a reload, whatever the mode is changed to", async () => {
    const first = await load();
    first.getState().saveSettings({ mode: "demo" });
    first.getState().setMascotEnabled(false);
    first.getState().saveSettings({
      mode: "live",
      provider: "openai",
      apiKey: "sk-test",
      model: "gpt-6.1-terra",
      effort: "medium",
    });
    first.getState().saveSettings({ mode: "demo" });

    const next = await load();

    expect(next.getState().mascotEnabled).toBe(false);
    expect(next.getState().settings).toEqual({ mode: "demo" });
  });

  it("stays off when the saved choice of mode no longer holds", async () => {
    // Say, a Model that has since left the allowlist.
    save({ settings: { mode: "live" }, mascotEnabled: false });

    const store = await load();

    expect(store.getState().mascotEnabled).toBe(false);
    expect(store.getState().settings).toBeNull();
  });

  it("is saved before a mode is chosen, both off and back on", async () => {
    const first = await load();
    first.getState().setMascotEnabled(false);

    const second = await load();
    expect(second.getState().mascotEnabled).toBe(false);
    // The choice of mode is still to be made.
    expect(second.getState().isDialogOpen).toBe(true);
    second.getState().setMascotEnabled(true);

    const third = await load();
    expect(third.getState().mascotEnabled).toBe(true);
  });
});
