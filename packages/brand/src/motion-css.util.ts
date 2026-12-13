/**
 * The Motion tokens as Tailwind theme variables: `duration-micro`,
 * `delay-stagger` and `ease-enter` come from these.
 */
import type { MotionTokens } from "./motion-tokens.util.ts";

/** What a bare `transition-*` takes, in place of Tailwind's own. */
const DEFAULTS = { duration: "micro", easing: "standard" };

/**
 * `static`, so a `var(--ease-enter)` in a stylesheet works with no class that
 * uses the token.
 */
export const generateMotionCss = ({
  durations,
  easings,
}: MotionTokens): string => {
  const declarations = [
    ...Object.entries(durations).flatMap(([name, milliseconds]) => [
      `--transition-duration-${name}: ${milliseconds}ms;`,
      `--transition-delay-${name}: ${milliseconds}ms;`,
      // tw-animate-css's `delay-*` reads this one.
      `--animation-delay-${name}: ${milliseconds}ms;`,
    ]),
    ...Object.entries(easings).map(
      ([name, points]) => `--ease-${name}: cubic-bezier(${points.join(", ")});`,
    ),
    `--default-transition-duration: var(--transition-duration-${DEFAULTS.duration});`,
    `--default-transition-timing-function: var(--ease-${DEFAULTS.easing});`,
  ];

  return `@theme static {\n${declarations.map((line) => `  ${line}\n`).join("")}}\n`;
};
