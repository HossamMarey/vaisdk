import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createMascotSignals } from "./mascot-signals.service";

/** Every change and trigger, as `[name, value]`. A trigger has no value. */
const listen = (signals: ReturnType<typeof createMascotSignals>) => {
  const heard: [string, unknown][] = [];

  signals.subscribe((name, values) => {
    heard.push([name, name in values ? values[name as never] : undefined]);
  });

  return heard;
};

/** Types `count` characters, `everyMs` apart. */
const type = (
  signals: ReturnType<typeof createMascotSignals>,
  count: number,
  everyMs: number,
) => {
  for (let typed = 0; typed < count; typed++) {
    signals.noteTyping();
    vi.advanceTimersByTime(everyMs);
  }
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("the Mascot's signals", () => {
  it("start as an idle Mascot on an empty composer", () => {
    expect(createMascotSignals().read()).toEqual({
      isFocused: false,
      isEmpty: true,
      isTyping: false,
      typingPace: 0,
      direction: "ltr",
      caretX: 0.5,
      isSearching: false,
      isStreaming: false,
      hasError: false,
      isStopped: false,
      isHero: false,
    });
  });

  it("say what changed, and nothing when it didn't", () => {
    const signals = createMascotSignals();
    const heard = listen(signals);

    signals.setFocused(true);
    signals.setFocused(true);
    signals.setEmpty(false);
    signals.setFocused(false);

    expect(heard).toEqual([
      ["isFocused", true],
      ["isEmpty", false],
      ["isFocused", false],
    ]);
  });

  it("stop saying anything once unsubscribed", () => {
    const signals = createMascotSignals();
    const listener = vi.fn();

    signals.subscribe(listener)();
    signals.setFocused(true);

    expect(listener).not.toHaveBeenCalled();
  });

  it("measure the typing pace against 8 characters a second", () => {
    const signals = createMascotSignals();

    // 3 characters in the last second and a half, of the 12 that are full pace.
    type(signals, 3, 100);

    expect(signals.read()).toMatchObject({ isTyping: true, typingPace: 0.25 });
  });

  it("cap the typing pace at 1, however fast it gets", () => {
    const signals = createMascotSignals();

    type(signals, 40, 50);

    expect(signals.read().typingPace).toBe(1);
  });

  it("lower the typing pace as typing slows", () => {
    const signals = createMascotSignals();

    type(signals, 20, 50);
    type(signals, 4, 700);

    // Only the last 3 are still within the second and a half.
    expect(signals.read().typingPace).toBe(0.25);
  });

  it("settle to idle a second after the last character", () => {
    const signals = createMascotSignals();
    signals.noteTyping();

    vi.advanceTimersByTime(999);
    expect(signals.read().isTyping).toBe(true);

    vi.advanceTimersByTime(1);
    expect(signals.read()).toMatchObject({ isTyping: false, typingPace: 0 });
  });

  it("count the characters of a paste or input-method edit, not the edit", () => {
    const signals = createMascotSignals();

    // 6 of the 12 characters that are full pace, in one edit.
    signals.noteTyping(6);

    expect(signals.read().typingPace).toBe(0.5);
  });

  it("clamp the pace of a long paste to 1", () => {
    const signals = createMascotSignals();

    signals.noteTyping(500);

    expect(signals.read().typingPace).toBe(1);
  });

  it("start the pace again after a pause", () => {
    const signals = createMascotSignals();

    type(signals, 12, 100);
    vi.advanceTimersByTime(1000);
    signals.noteTyping();

    expect(signals.read().typingPace).toBeCloseTo(1 / 12);
  });

  it("fire send, which ends the typing", () => {
    const signals = createMascotSignals();
    signals.noteTyping();
    const heard = listen(signals);

    signals.send();

    expect(heard.map(([name]) => name)).toEqual([
      "isTyping",
      "typingPace",
      "send",
    ]);
    expect(signals.read().isTyping).toBe(false);
  });

  it("fire flip every time", () => {
    const signals = createMascotSignals();
    const heard = listen(signals);

    signals.flip();
    signals.flip();

    expect(heard).toEqual([
      ["flip", undefined],
      ["flip", undefined],
    ]);
  });

  it("keep the caret's last place when only its line's direction is known", () => {
    const signals = createMascotSignals();

    signals.setCaret({ direction: "ltr", x: 0.8 });
    signals.setCaret({ direction: "rtl" });

    expect(signals.read()).toMatchObject({ direction: "rtl", caretX: 0.8 });
  });

  it("take the Conversation's state together", () => {
    const signals = createMascotSignals();
    const heard = listen(signals);

    signals.setConversation({
      isSearching: true,
      isStreaming: true,
      hasError: false,
      isStopped: false,
      isHero: false,
    });

    expect(heard).toEqual([
      ["isSearching", true],
      ["isStreaming", true],
    ]);
  });
});
