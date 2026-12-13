// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { motion } from "motion/react";
import { createPortal } from "react-dom";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { MascotSignals } from "../services/mascot-signals.interface";
import { createMascotSignals } from "../services/mascot-signals.service";
import type { MascotPlacement } from "../types/mascot-signals.types";
import { type FlightTravel, useFlight } from "./use-flight";

const Box = ({
  signals,
  isStill,
  placement = "perched",
}: {
  signals: MascotSignals;
  isStill: boolean;
  placement?: MascotPlacement;
}) => {
  const flight = useFlight(signals, isStill, placement);

  return (
    <motion.div
      ref={flight.ref}
      animate={flight.controls}
      data-testid={placement}
    />
  );
};

/** jsdom lays nothing out: a box 56 wide, 16 into a frame 600 wide. */
const PLACE = {
  offsetParent: { clientWidth: 600 },
  offsetWidth: 56,
  offsetLeft: 16,
};

beforeEach(() => {
  for (const [name, value] of Object.entries(PLACE)) {
    Object.defineProperty(HTMLElement.prototype, name, {
      configurable: true,
      get: () => value,
    });
  }
});

afterEach(() => {
  cleanup();
  for (const name of Object.keys(PLACE)) {
    Reflect.deleteProperty(HTMLElement.prototype, name);
  }
});

const nextFrames = () =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, 100)));

describe("useFlight", () => {
  it("lands at once when less motion is asked for mid-flight", async () => {
    const signals = createMascotSignals();
    const { getByTestId, rerender } = render(
      <Box signals={signals} isStill={false} />,
    );
    const box = getByTestId("perched");

    act(() => signals.flip());
    await waitFor(() => expect(box.style.transform).toContain("translateX"));
    await nextFrames();
    expect(box.style.transform).toContain("translateX");

    rerender(<Box signals={signals} isStill={true} />);

    await waitFor(() => expect(box.style.transform).toBe("none"), {
      timeout: 100,
    });
    await nextFrames();
    expect(box.style.transform).toBe("none");
  });

  /** Two slots, and the holder `useFlight` moves between them. */
  const makeStage = () => {
    const hero = document.body.appendChild(document.createElement("div"));
    const perched = document.body.appendChild(document.createElement("div"));
    const holder = document.createElement("div");

    return {
      hero,
      perched,
      holder,
      departedRef: { current: null as DOMRect | null },
    };
  };

  const Traveller = ({
    signals,
    isStill,
    placement,
    travel,
  }: {
    signals: MascotSignals;
    isStill: boolean;
    placement: MascotPlacement;
    travel: FlightTravel;
  }) => {
    const flight = useFlight(signals, isStill, placement, travel);

    return createPortal(
      <motion.div
        ref={flight.ref}
        animate={flight.controls}
        data-testid="traveller"
      />,
      travel.holder!,
    );
  };

  const HERO_RECT = new DOMRect(300, 120, 112, 112);
  const PERCHED_RECT = new DOMRect(560, 520, 56, 56);
  const originalRect = HTMLElement.prototype.getBoundingClientRect;

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = originalRect;
    document.body.replaceChildren();
  });

  /** The box is as big as the slot it stands in. */
  const mockRects = (perched: HTMLElement) => {
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return this.closest("div:not([data-testid])")?.parentElement === perched
        ? PERCHED_RECT
        : HERO_RECT;
    };
  };

  it.each([
    [false, "translate"],
    [true, "none"],
  ])(
    "moves the same box into the perch, from where its hero slot was (still: %s)",
    async (isStill, transform) => {
      const signals = createMascotSignals();
      const { hero, perched, holder, departedRef } = makeStage();
      mockRects(perched);
      const travel = (slot: HTMLElement) => ({ holder, slot, departedRef });
      const { rerender } = render(
        <Traveller
          signals={signals}
          isStill={isStill}
          placement="hero"
          travel={travel(hero)}
        />,
        { container: document.body.appendChild(document.createElement("div")) },
      );
      const box = screen.getByTestId("traveller");
      expect(holder.parentElement).toBe(hero);

      // The hero's slot leaves the screen, taking the box, then says where it was.
      hero.remove();
      departedRef.current = HERO_RECT;
      rerender(
        <Traveller
          signals={signals}
          isStill={isStill}
          placement="perched"
          travel={travel(perched)}
        />,
      );

      expect(holder.parentElement).toBe(perched);
      expect(perched.querySelector("[data-testid=traveller]")).toBe(box);
      await nextFrames();
      if (isStill) {
        expect(box.style.transform).toBe(transform);
      } else {
        expect(box.style.transform).toContain(transform);
      }
    },
  );
});
