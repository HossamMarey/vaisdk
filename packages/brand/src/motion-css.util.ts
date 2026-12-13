/**
 * The Motion tokens as Tailwind theme variables: `duration-micro`,
 * `delay-stagger` and `ease-enter` come from these. Each spring also comes as
 * `--ease-spring-*` with `--transition-duration-spring-*`, for CSS.
 */
import type { MotionTokens } from "./motion-tokens.util.ts";
import { toSpringCss } from "./spring-css.util.ts";

/** What a bare `transition-*` takes, in place of Tailwind's own. */
const DEFAULTS = { duration: "micro", easing: "standard" };

/**
 * `static`, so a `var(--ease-enter)` in a stylesheet works with no class that
 * uses the token.
 */
export const generateMotionCss = ({
  durations,
  easings,
  springs,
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
    ...Object.entries(springs).flatMap(([name, spring]) => {
      const { easing, milliseconds } = toSpringCss(spring);

      return [
        `--transition-duration-spring-${name}: ${milliseconds}ms;`,
        `--ease-spring-${name}: ${easing};`,
      ];
    }),
    `--default-transition-duration: var(--transition-duration-${DEFAULTS.duration});`,
    `--default-transition-timing-function: var(--ease-${DEFAULTS.easing});`,
  ];

  return `@theme static {\n${declarations.map((line) => `  ${line}\n`).join("")}}\n`;
};
