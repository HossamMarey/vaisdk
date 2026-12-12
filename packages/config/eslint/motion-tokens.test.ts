import { describe, expect, it } from "vitest";

import { lintMessages, lintSource } from "./lint-source";

const RULE = "motion/tokens-only";

const APP_FILE = "apps/web/modules/chat/components/message-card.tsx";

const string = (value: string) =>
  `export const value = ${JSON.stringify(value)};\n`;

/** Only this rule's findings. */
const findings = async (source: string, filePath = APP_FILE) => {
  const ruleIds = await lintSource(filePath, source);
  return ruleIds.filter((ruleId) => ruleId === RULE);
};

const messagesFor = async (source: string) => {
  const messages = await lintMessages(APP_FILE, source);
  return messages
    .filter(({ ruleId }) => ruleId === RULE)
    .map(({ message }) => message);
};

describe("raw motion values in Tailwind classes", () => {
  it.each([
    "duration-150",
    "delay-75",
    "md:hover:duration-200",
    "data-open:duration-100",
    "!duration-150",
    "duration-150!",
    "animation-duration-300",
    "animation-delay-100",
    "duration-[350ms]",
    "delay-[0.2s]",
    "[transition-duration:350ms]",
    "[transition:opacity_200ms]",
    "[animation-delay:2s]",
    "animate-[spin_2s_linear_infinite]",
  ])("rejects the raw duration in %s", async (classes) => {
    expect(await findings(string(`flex ${classes}`))).toEqual([RULE]);
  });

  it.each([
    "ease-in",
    "ease-out",
    "ease-in-out",
    "motion-safe:ease-out",
    "ease-[cubic-bezier(0,0,1,1)]",
    "[transition-timing-function:ease-in]",
    "[transition-timing-function:cubic-bezier(0,0,1,1)]",
  ])("rejects the raw easing in %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([RULE]);
  });

  it.each([
    "duration-micro duration-enter duration-hero",
    "duration-stagger duration-loop delay-stagger",
    "ease-standard ease-enter ease-exit ease-linear",
    "transition-colors motion-reduce:transition-none",
    // Zero is no motion, not a value of the brand.
    "duration-0 delay-0 motion-reduce:duration-0",
    "duration-(--sheet-duration)",
    "animate-spin animate-pulse animate-in fade-in-0 zoom-in-95",
    "ring-3 z-50 opacity-50",
  ])("accepts %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([]);
  });

  it("rejects a raw duration in shadcn's copies too", async () => {
    const copy = "apps/web/common/components/ui/badge.tsx";

    expect(await findings(string("duration-100"), copy)).toEqual([RULE]);
    expect(await findings(string("duration-[0.2s]"), copy)).toEqual([RULE]);
  });
});

describe("raw motion values in styles and `motion` props", () => {
  const object = (body: string) =>
    `declare const id: string;\nexport const value = { id, ${body} };\n`;

  it.each([
    "duration: 0.2",
    "delay: 0.1",
    "repeatDelay: 1",
    "staggerChildren: 0.05",
    "delayChildren: 0.2",
    "visualDuration: 0.4",
    'duration: "200ms"',
    "duration: id ? 0 : 0.3",
    'transitionDuration: "150ms"',
    "transitionDelay: 150",
    'animationDuration: "1.5s"',
    'transition: "opacity 200ms"',
    'animation: "spin 2s linear infinite"',
  ])("rejects the raw duration in %s", async (body) => {
    expect(await findings(object(body))).toEqual([RULE]);
  });

  it.each([
    'ease: "easeOut"',
    'easing: "ease-in-out"',
    "ease: [0.4, 0, 0.2, 1]",
    'transitionTimingFunction: "ease"',
    'transition: "opacity var(--transition-duration-micro) ease-in"',
    'anything: "cubic-bezier(0.4, 0, 0.2, 1)"',
  ])("rejects the raw easing in %s", async (body) => {
    expect(await findings(object(body))).toEqual([RULE]);
  });

  it.each(["stiffness: 500", "damping: 38", "mass: 2", "bounce: 0.3"])(
    "rejects the raw spring in %s",
    async (body) => {
      expect(await findings(object(body))).toEqual([RULE]);
    },
  );

  it.each([
    [
      "a `motion` prop",
      "export const Dot = () => <motion.span transition={{ duration: 1 }} />;",
    ],
    [
      "a constant",
      "const SHIMMER_S = 1.6;\nexport const transition = { duration: SHIMMER_S };",
    ],
    [
      "a shorthand property",
      "const duration = 0.3;\nexport const transition = { duration };",
    ],
    [
      "a stagger worked out by hand",
      "export const delayOf = (index: number) => ({ delay: index * 0.1 });",
    ],
    [
      "a `stagger()` call",
      "declare const stagger: (seconds: number) => number;\nexport const value = stagger(0.1);",
    ],
    [
      "a `cubicBezier()` call",
      "declare const cubicBezier: (...points: number[]) => number;\nexport const value = cubicBezier(0, 0, 1, 1);",
    ],
    [
      "a style set by hand",
      'export const fade = (element: HTMLElement) => {\n  element.style.transition = "opacity 200ms";\n};',
    ],
    [
      "a chart's animation prop",
      "export const Chart = () => <Bar animationDuration={300} />;",
    ],
  ])("rejects a raw value in %s", async (_, source) => {
    expect(await findings(`${source}\n`)).toEqual([RULE]);
  });

  /** `declarations`, then a transition that takes its `duration` from them. */
  const behind = (declarations: string, use: string) =>
    `declare const motionTokens: any;\ndeclare const key: "fast";\ndeclare const index: number;\n${declarations}\nexport const Dot = () => <motion.div transition={{ ${use} }} />;\n`;

  it.each([
    [
      "an object member",
      "const timings = { fast: 0.3 };",
      "duration: timings.fast",
    ],
    [
      "a nested member",
      "const timings = { in: { fast: 0.3 } };",
      "duration: timings.in.fast",
    ],
    [
      "a member of an `as const` object",
      "const timings = { fast: 0.3 } as const;",
      "duration: timings.fast",
    ],
    [
      "a member named by a string",
      'const timings = { "fast": 0.3 };',
      'duration: timings["fast"]',
    ],
    [
      "a member picked at run time",
      "const timings = { fast: 0.3 };",
      "duration: timings[key]",
    ],
    [
      "a member from a spread",
      "const base = { fast: 0.3 };\nconst timings = { ...base };",
      "duration: timings.fast",
    ],
    ["an array item", "const delays = [0, 0.3];", "delay: delays[1]"],
    [
      "a destructured member",
      "const timings = { fast: 0.3 };\nconst { fast } = timings;",
      "duration: fast",
    ],
    ["an alias", "const slow = 0.3;\nconst fast = slow;", "duration: fast"],
    ["a `let` never set again", "let fast = 0.3;", "duration: fast"],
    [
      "a stagger times a member",
      "const timings = { step: 0.1 };",
      "delay: index * timings.step",
    ],
    [
      "a CSS time built from a member",
      "const timings = { fast: 0.3 };",
      "transitionDuration: `${timings.fast}s`",
    ],
  ])("rejects a raw value behind %s", async (_, declarations, use) => {
    expect(await findings(behind(declarations, use))).toEqual([RULE]);
  });

  it("rejects a raw default of a parameter", async () => {
    const source =
      "export const fade = (duration = 0.3) => ({ opacity: 1, duration });\n";

    expect(await findings(source)).toEqual([RULE]);
  });

  it("rejects a raw spring behind a member", async () => {
    const source =
      "const spring = { stiff: 500 };\nexport const transition = { stiffness: spring.stiff };\n";

    expect(await findings(source)).toEqual([RULE]);
  });

  it.each([
    [
      "a token kept in an object",
      "const timings = { fast: motionTokens.durations.micro };",
      "duration: timings.fast",
    ],
    [
      "a destructured token",
      "const { stagger } = motionTokens.durations;",
      "delay: stagger * 2",
    ],
    [
      "zero in an object",
      "const timings = { none: 0 };",
      "delay: timings.none",
    ],
    [
      "a member that is not there",
      "const timings = { fast: 0.3 };",
      "duration: timings.other",
    ],
    ["a `let` set again", "let fast = 0;\nfast = index;", "duration: fast"],
    [
      "names that go in a circle",
      "const a: number = b;\nconst b: number = a;",
      "duration: a",
    ],
    [
      "a CSS time built from a token",
      "const timings = { fast: motionTokens.durations.micro };",
      "transitionDuration: `${timings.fast}s`",
    ],
  ])("accepts %s", async (_, declarations, use) => {
    expect(await findings(behind(declarations, use))).toEqual([]);
  });

  it.each([
    "duration: motionTokens.durations.enter",
    "ease: motionTokens.easings.enter",
    "delay: motionTokens.durations.stagger * 2",
    'ease: "linear"',
    "duration: 0",
    "delay: id ? 0 : motionTokens.durations.micro",
    'transition: "opacity var(--transition-duration-micro) var(--ease-enter)"',
    'transition: "none"',
    'type: "spring"',
    "repeat: 3",
    // Not motion.
    "delayDuration: 300",
    "timeout: 5000",
    'label: "10s"',
  ])("accepts %s", async (body) => {
    const source = `declare const motionTokens: any;\n${object(body)}`;

    expect(await findings(source)).toEqual([]);
  });

  it("accepts a curve built from a token's points", async () => {
    const source =
      "export const toCss = (points: number[]) => `cubic-bezier(${points.join()})`;\n";

    expect(await findings(source)).toEqual([]);
  });

  it("accepts a spring taken whole from the tokens", async () => {
    const source =
      'import { motionTokens } from "@sahm/brand/motion";\n\nexport const transition = motionTokens.springs.gentle;\n';

    expect(await findings(source)).toEqual([]);
  });

  it.each([
    "apps/web/modules/chat/components/message-card.test.tsx",
    "apps/web/e2e/chat.e2e.ts",
    "packages/brand/src/motion-ts.util.ts",
  ])("leaves %s alone", async (filePath) => {
    expect(await findings(string("duration-150"), filePath)).toEqual([]);
  });
});

describe("the raw motion message", () => {
  it.each([
    ['export const value = "duration-150";', "`duration-micro`"],
    ['export const value = "ease-out";', "`ease-enter`"],
    ["export const value = { stiffness: 500 };", "`motionTokens.springs`"],
    ["export const value = { duration: 2 };", "`motionTokens.durations`"],
  ])("for %s names the token to use", async (source, token) => {
    const [message] = await messagesFor(`${source}\n`);

    expect(message).toContain(token);
    expect(message).toContain("DESIGN.md");
  });
});
