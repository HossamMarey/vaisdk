// @vitest-environment jsdom
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createMascotSignals } from "../services/mascot-signals.service";
import { Mascot } from "./mascot";

const getMascot = () => document.querySelector("[data-mascot]")!;
const getDrawing = () => document.querySelector("[data-mascot-drawing]")!;
const read = (name: string) => getMascot().getAttribute(name);
const getPose = () => getDrawing().getAttribute("data-mascot-pose");

/** jsdom has no `matchMedia`, so this one says what it's told to. */
const preferLessMotion = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the Mascot", () => {
  it("is hidden from screen readers and takes no clicks", () => {
    render(<Mascot signals={createMascotSignals()} />);

    expect(getMascot().getAttribute("aria-hidden")).toBe("true");
    expect(getMascot().getAttribute("data-mascot-placement")).toBe("perched");
    expect(getMascot().className).toContain("pointer-events-none");
  });

  it("marks hero placement when shown in an empty Conversation", () => {
    render(<Mascot signals={createMascotSignals()} placement="hero" />);

    expect(getMascot().getAttribute("data-mascot-placement")).toBe("hero");
    expect(getMascot().getAttribute("aria-hidden")).toBe("true");
  });

  it("starts from the signals as they are, before anything changes", () => {
    const signals = createMascotSignals();
    signals.setFocused(true);
    signals.setEmpty(false);

    render(<Mascot signals={signals} />);

    expect(read("data-mascot-reaction")).toBe("thoughtful");
    expect(getPose()).toBe("thoughtful");
  });

  it("says what it's told to do as the signals change", () => {
    const signals = createMascotSignals();
    render(<Mascot signals={signals} />);
    expect(read("data-mascot-reaction")).toBe("idle");

    act(() => signals.setFocused(true));
    expect(read("data-mascot-reaction")).toBe("awake");

    act(() => signals.noteTyping());
    expect(read("data-mascot-reaction")).toBe("typing");

    act(() => signals.send());
    expect(read("data-mascot-trigger")).toBe("send");

    act(() => signals.flip());
    expect(read("data-mascot-trigger")).toBe("flip");
  });

  it("falls asleep after about a minute idle, and wakes on focus", () => {
    vi.useFakeTimers();
    const signals = createMascotSignals();
    render(<Mascot signals={signals} />);

    act(() => vi.advanceTimersByTime(59_000));
    expect(getPose()).toBe("idle");

    act(() => vi.advanceTimersByTime(2_000));
    expect(getPose()).toBe("asleep");

    act(() => signals.setFocused(true));
    expect(getPose()).toBe("awake");

    // Left again, it takes another minute to sleep.
    act(() => signals.setFocused(false));
    expect(getPose()).toBe("idle");
  });

  it("holds the still pose for a person who asked for less motion", () => {
    preferLessMotion();
    const signals = createMascotSignals();
    render(<Mascot signals={signals} />);

    act(() => {
      signals.setFocused(true);
      signals.noteTyping();
      signals.send();
    });

    expect(read("data-mascot-reaction")).toBe("still");
    expect(getPose()).toBe("still");
  });
});
