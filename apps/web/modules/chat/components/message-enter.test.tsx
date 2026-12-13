// @vitest-environment jsdom
/** New Messages rise softly when arriving, and render at rest otherwise or under reduced motion. */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { tokens } from "@sahm/brand/tokens";

import { MessageEnter } from "./message-enter";

const originalMatchMedia = window.matchMedia;

const mockMatchMedia = (isReduced: boolean) => {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" ? isReduced : false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
};

afterEach(() => {
  cleanup();
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe("MessageEnter", () => {
  it("renders immediately at rest when shouldEnter is false", () => {
    mockMatchMedia(false);
    const { container } = render(
      <MessageEnter role="user" shouldEnter={false}>
        <p>Saved message</p>
      </MessageEnter>,
    );

    expect(screen.getByText("Saved message")).toBeTruthy();
    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.getAttribute("data-message-enter")).toBeNull();
    expect(wrapper.style.opacity).not.toBe("0");
  });

  it("starts hidden and offset when shouldEnter is true and motion is allowed", () => {
    mockMatchMedia(false);
    const { container } = render(
      <MessageEnter role="user" shouldEnter>
        <p>New message</p>
      </MessageEnter>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.getAttribute("data-message-enter")).toBe("true");
    expect(Number(wrapper.style.opacity)).toBeLessThan(1);
    expect(wrapper.style.transform).toContain("translateY");
  });

  it.each([
    ["user", tokens.spacing.md],
    ["assistant", tokens.spacing.sm],
  ] as const)("rises a %s Message by a Brand spacing token", (role, rise) => {
    mockMatchMedia(false);
    const { container } = render(
      <MessageEnter role={role} shouldEnter>
        <p>New message</p>
      </MessageEnter>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.style.transform).toBe(`translateY(${rise}px)`);
  });

  it("renders immediately at rest under reduced motion even when shouldEnter is true", () => {
    mockMatchMedia(true);
    const { container } = render(
      <MessageEnter role="assistant" shouldEnter>
        <p>New answer</p>
      </MessageEnter>,
    );

    const wrapper = container.firstElementChild as HTMLElement;
    expect(wrapper.getAttribute("data-message-enter")).toBeNull();
    expect(wrapper.style.opacity).not.toBe("0");
  });
});
