// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { motion } from "motion/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { MascotSignals } from "../services/mascot-signals.interface";
import { createMascotSignals } from "../services/mascot-signals.service";
import type { MascotPlacement } from "../types/mascot-signals.types";
import { useFlight } from "./use-flight";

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

  it("flies from hero to composer perch when placement changes in the same commit", async () => {
    const signals = createMascotSignals();
    const heroRect = new DOMRect(300, 120, 112, 112);
    const perchedRect = new DOMRect(560, 520, 56, 56);
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return this.dataset["testid"] === "hero" ? heroRect : perchedRect;
    };

    try {
      const { getByTestId, rerender } = render(
        <Box key="hero" signals={signals} isStill={false} placement="hero" />,
      );

      rerender(
        <Box
          key="perched"
          signals={signals}
          isStill={false}
          placement="perched"
        />,
      );

      const perched = getByTestId("perched");
      await waitFor(() =>
        expect(perched.style.transform).toContain("translate"),
      );
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalRect;
    }
  });

  it("skips the hero-to-perch flight under reduced motion", async () => {
    const signals = createMascotSignals();
    const heroRect = new DOMRect(300, 120, 112, 112);
    const perchedRect = new DOMRect(560, 520, 56, 56);
    const originalRect = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return this.dataset["testid"] === "hero" ? heroRect : perchedRect;
    };

    try {
      const { getByTestId, rerender } = render(
        <Box key="hero" signals={signals} isStill={true} placement="hero" />,
      );

      rerender(
        <Box
          key="perched"
          signals={signals}
          isStill={true}
          placement="perched"
        />,
      );

      const perched = getByTestId("perched");
      await nextFrames();
      expect(perched.style.transform).toBe("none");
    } finally {
      HTMLElement.prototype.getBoundingClientRect = originalRect;
    }
  });
});
