/**
 * A spring as CSS can play it: a `linear()` easing through its path, and how
 * long it takes to settle. CSS has no springs, and this one needs no JavaScript.
 */
import type { Spring } from "./motion-tokens.util.ts";

/** It has settled once it stays this close to the end. */
const SETTLED = 0.001;
/** Points along the curve. CSS joins them with straight lines. */
const POINTS = 41;
const STEP_SECONDS = 0.001;
const DECIMALS = 4;

/** Where the spring is `seconds` after starting still at 0, heading for 1. */
const positionAt = (
  { stiffness, damping, mass }: Spring,
  seconds: number,
): number => {
  const natural = Math.sqrt(stiffness / mass);
  const ratio = damping / (2 * Math.sqrt(stiffness * mass));

  if (ratio < 1) {
    const damped = natural * Math.sqrt(1 - ratio ** 2);
    const swing =
      Math.cos(damped * seconds) +
      ((ratio * natural) / damped) * Math.sin(damped * seconds);

    return 1 - Math.exp(-ratio * natural * seconds) * swing;
  }
  if (ratio === 1) {
    return 1 - Math.exp(-natural * seconds) * (1 + natural * seconds);
  }
  const spread = Math.sqrt(ratio ** 2 - 1);
  const slow = -natural * (ratio - spread);
  const fast = -natural * (ratio + spread);

  return (
    1 -
    (fast * Math.exp(slow * seconds) - slow * Math.exp(fast * seconds)) /
      (fast - slow)
  );
};

/** The first moment after which it stays settled, in whole milliseconds. */
const settleMilliseconds = (spring: Spring): number => {
  // Far past any spring worth animating with.
  const limit = 10 / STEP_SECONDS;
  let last = 0;

  for (let step = 0; step <= limit; step++) {
    if (Math.abs(1 - positionAt(spring, step * STEP_SECONDS)) >= SETTLED) {
      last = step;
    }
  }

  return Math.ceil((last + 1) * STEP_SECONDS * 1000);
};

export const toSpringCss = (
  spring: Spring,
): { easing: string; milliseconds: number } => {
  const milliseconds = settleMilliseconds(spring);
  const points = Array.from({ length: POINTS }, (_, index) => {
    if (index === POINTS - 1) return 1;

    const seconds = (milliseconds / 1000) * (index / (POINTS - 1));

    return Number(positionAt(spring, seconds).toFixed(DECIMALS));
  });

  return { easing: `linear(${points.join(", ")})`, milliseconds };
};
