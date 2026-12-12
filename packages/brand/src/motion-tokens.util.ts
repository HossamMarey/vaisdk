/**
 * The `motion:` block of DESIGN.md. design.md 0.4.0 has no motion schema, so it
 * hands the block over as an unknown key and the brand build reads and checks it.
 */
import type { DesignSystemState, Finding } from "@google/design.md/linter";

/** Every Motion token there is. Apps and both platforms name them. */
const DURATIONS = ["micro", "enter", "hero", "stagger", "loop"] as const;
const EASINGS = ["standard", "enter", "exit"] as const;
const SPRINGS = ["snappy", "gentle", "flight"] as const;

const SPRING_VALUES = ["stiffness", "damping", "mass"] as const;

/** A duration as DESIGN.md writes it. */
const MILLISECONDS = /^(\d+)ms$/;
const CUBIC_BEZIER = /^cubic-bezier\(\s*([^()]*)\)$/;

/** The control points of a CSS `cubic-bezier()`. */
export type Bezier = [number, number, number, number];

export type Spring = Record<(typeof SPRING_VALUES)[number], number>;

export interface MotionTokens {
  /** In milliseconds. */
  durations: Record<string, number>;
  easings: Record<string, Bezier>;
  springs: Record<string, Spring>;
}

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : {};

const toMilliseconds = (value: unknown): number | undefined => {
  const match = MILLISECONDS.exec(String(value));

  return match ? Number(match[1]) : undefined;
};

/** CSS takes any y, but x only from 0 to 1. */
const toBezier = (value: unknown): Bezier | undefined => {
  const points = CUBIC_BEZIER.exec(String(value))?.[1]
    ?.split(",")
    .map((point) => (point.trim() === "" ? Number.NaN : Number(point)));

  if (points?.length !== 4 || !points.every(Number.isFinite)) return undefined;

  const [x1, y1, x2, y2] = points as Bezier;
  const isInRange = (x: number) => x >= 0 && x <= 1;

  return isInRange(x1) && isInRange(x2) ? [x1, y1, x2, y2] : undefined;
};

const toSpring = (value: unknown): Spring | undefined => {
  const spring = asRecord(value);
  const isPositive = (name: string) =>
    typeof spring[name] === "number" && spring[name] > 0;

  return SPRING_VALUES.every(isPositive)
    ? (Object.fromEntries(
        SPRING_VALUES.map((name) => [name, spring[name]]),
      ) as Spring)
    : undefined;
};

/** Each group of the `motion:` block, the tokens it needs and how one reads. */
const GROUPS = {
  durations: {
    names: DURATIONS,
    read: toMilliseconds,
    expected: "a duration in whole milliseconds, such as `150ms`",
  },
  easings: {
    names: EASINGS,
    read: toBezier,
    expected:
      "a curve such as `cubic-bezier(0.4, 0, 0.2, 1)`, with x from 0 to 1",
  },
  springs: {
    names: SPRINGS,
    read: toSpring,
    expected: "a positive stiffness, damping and mass",
  },
};

/**
 * The Motion tokens, and one error per token that is missing or unreadable.
 * With an error, the tokens are incomplete and nothing is to be generated.
 */
export const readMotionTokens = (
  designSystem: Pick<DesignSystemState, "unknownKeyValues">,
): { tokens: MotionTokens; findings: Finding[] } => {
  const block = asRecord(designSystem.unknownKeyValues?.["motion"]);
  const findings: Finding[] = [];

  const groups = Object.entries(GROUPS).map(([group, spec]) => {
    const written = asRecord(block[group]);
    const names = new Set([...spec.names, ...Object.keys(written)]);
    const read = [...names].map((name) => {
      const value = spec.read(written[name]);

      if (value === undefined) {
        findings.push({
          severity: "error",
          path: `motion.${group}.${name}`,
          message: `The Motion tokens need motion.${group}.${name}: ${spec.expected}.`,
        });
      }

      return [name, value] as const;
    });

    return [group, Object.fromEntries(read)] as const;
  });

  return {
    tokens: Object.fromEntries(groups) as unknown as MotionTokens,
    findings,
  };
};

/**
 * Whether `finding` is design.md saying it drops the `motion:` block. It does;
 * the brand build reads it.
 */
export const isDroppedMotionWarning = ({ severity, path }: Finding): boolean =>
  severity === "warning" && path === "motion";
