// @vitest-environment jsdom
/** The script that runs in <head>, before anything is painted. */
import { afterEach, describe, expect, it, vi } from "vitest";

import { AI_SETTINGS_STORAGE_KEY } from "./ai-settings-storage.const";
import {
  JS_READY_ATTRIBUTE,
  MASCOT_OFF_ATTRIBUTE,
  MASCOT_PREFERENCE_SCRIPT,
} from "./mascot-preference.const";

/** Runs it as the browser would, and says whether it hid the Mascot. */
const isHiddenAfterRunning = (saved: string | null) => {
  if (saved !== null) {
    window.localStorage.setItem(AI_SETTINGS_STORAGE_KEY, saved);
  }
  new Function(MASCOT_PREFERENCE_SCRIPT)();

  return document.documentElement.hasAttribute(MASCOT_OFF_ATTRIBUTE);
};

const savedState = (state: unknown) => JSON.stringify({ state, version: 0 });

afterEach(() => {
  window.localStorage.clear();
  document.documentElement.removeAttribute(MASCOT_OFF_ATTRIBUTE);
  document.documentElement.removeAttribute(JS_READY_ATTRIBUTE);
  vi.restoreAllMocks();
});

describe("the Mascot preference script", () => {
  it.each([
    ["nothing is saved", null],
    ["what's saved isn't JSON", "{off"],
    ["what's saved isn't the settings", "null"],
    [
      "the settings were saved before the field",
      savedState({ settings: null }),
    ],
    ["the Mascot is on", savedState({ mascotEnabled: true })],
    ["the field isn't a boolean", savedState({ mascotEnabled: "false" })],
  ])("shows the Mascot when %s", (_when, saved) => {
    expect(isHiddenAfterRunning(saved)).toBe(false);
  });

  it("hides a Mascot that was turned off", () => {
    expect(isHiddenAfterRunning(savedState({ mascotEnabled: false }))).toBe(
      true,
    );
  });

  it("shows the Mascot where storage is blocked", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new DOMException("blocked", "SecurityError");
    });

    expect(isHiddenAfterRunning(null)).toBe(false);
    expect(document.documentElement.hasAttribute(JS_READY_ATTRIBUTE)).toBe(
      true,
    );
  });

  it("marks <html> with data-js so CSS entrance keyframes run only with JS", () => {
    isHiddenAfterRunning(null);

    expect(document.documentElement.hasAttribute(JS_READY_ATTRIBUTE)).toBe(
      true,
    );
  });
});
