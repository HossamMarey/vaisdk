// @vitest-environment jsdom
import { act, cleanup, render, waitFor } from "@testing-library/react";
import { motion } from "motion/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { MascotSignals } from "../services/mascot-signals.interface";
import { createMascotSignals } from "../services/mascot-signals.service";
import { useFlight } from "./use-flight";

const Box = ({
  signals,
  isStill,
}: {
  signals: MascotSignals;
  isStill: boolean;
}) => {
  const flight = useFlight(signals, isStill);

  return (
    <motion.div ref={flight.ref} animate={flight.controls} data-testid="box" />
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
    const box = getByTestId("box");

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
});
