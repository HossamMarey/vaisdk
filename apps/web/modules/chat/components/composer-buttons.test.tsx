// @vitest-environment jsdom
/** The composer's primary action morph and slide-out Stop button. */
import { cleanup, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/common/components/ui/tooltip";

import type { ComposerDraft } from "../types/composer-draft.interface";
import { ComposerButtons } from "./composer-buttons";

const stubReducedMotion = (isReduced: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)" && isReduced,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
};

const makeProps = (
  overrides: Partial<Parameters<typeof ComposerButtons>[0]> = {},
) => ({
  sendLabel: "Send",
  queueLabel: "Queue",
  stopLabel: "Stop",
  isAnswering: false,
  hasText: false,
  draftRef: createRef<ComposerDraft>(),
  onStop: vi.fn(),
  ...overrides,
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ComposerButtons", () => {
  it("keeps the same primary button across Send, Stop, Queue and back", () => {
    stubReducedMotion(false);
    const props = makeProps();
    const { rerender } = render(
      <TooltipProvider>
        <ComposerButtons {...props} />
      </TooltipProvider>,
    );

    const primary = screen.getByRole("button", { name: "Send" });
    expect(
      primary.querySelector('[data-composer-action-icon="send"]'),
    ).not.toBeNull();

    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Stop" })).toBe(primary);
    // The new icon mounts immediately when the action changes, never waiting for exit.
    expect(
      primary.querySelector('[data-composer-action-icon="stop"]'),
    ).not.toBeNull();
    expect(primary.querySelector("svg.lucide-square")).not.toBeNull();

    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering hasText />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Queue" })).toBe(primary);
    expect(
      primary.querySelector('[data-composer-action-icon="queue"]'),
    ).not.toBeNull();
    expect(primary.querySelector("svg.lucide-list-plus")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Stop" })).not.toBe(primary);

    // Clearing the draft while streaming returns Stop to the primary button
    // without leaving a second accessible Stop button behind during exit.
    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering hasText={false} />
      </TooltipProvider>,
    );
    expect(screen.getAllByRole("button", { name: "Stop" })).toEqual([primary]);
    expect(
      primary.querySelector('[data-composer-action-icon="stop"]'),
    ).not.toBeNull();

    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering={false} hasText={false} />
      </TooltipProvider>,
    );
    expect(screen.getByRole("button", { name: "Send" })).toBe(primary);
    expect(
      primary.querySelector('[data-composer-action-icon="send"]'),
    ).not.toBeNull();
    expect(primary.querySelector("svg.lucide-send-horizontal")).not.toBeNull();
  });

  it("returns focus to the draft if side Stop leaves while focused", () => {
    stubReducedMotion(false);
    const focus = vi.fn();
    const draftRef = {
      current: { getText: () => "", setText: () => {}, focus },
    };
    const props = makeProps({ isAnswering: true, hasText: true, draftRef });
    const { rerender } = render(
      <TooltipProvider>
        <ComposerButtons {...props} />
      </TooltipProvider>,
    );

    screen.getByRole("button", { name: "Stop" }).focus();
    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering={false} hasText={true} />
      </TooltipProvider>,
    );

    expect(focus).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
  });

  it("swaps immediately with no lingering exiting nodes under reduced motion", () => {
    stubReducedMotion(true);
    const props = makeProps({ isAnswering: true, hasText: true });
    const { rerender, container } = render(
      <TooltipProvider>
        <ComposerButtons {...props} />
      </TooltipProvider>,
    );

    expect(container.querySelector("[data-composer-side-stop]")).not.toBeNull();

    rerender(
      <TooltipProvider>
        <ComposerButtons {...props} isAnswering={false} hasText={false} />
      </TooltipProvider>,
    );

    expect(container.querySelector("[data-composer-side-stop]")).toBeNull();
    expect(screen.getByRole("button", { name: "Send" })).toBeDefined();
  });
});
