import { describe, expect, it } from "vitest";

import { lintMessages, lintSource } from "./lint-source";

const RULE = "sahm/no-raw-design-values";

const APP_FILE = "apps/web/modules/chat/components/message-card.tsx";

const string = (value: string) => `export const value = "${value}";\n`;

/** Only this rule's findings. */
const findings = async (source: string, filePath = APP_FILE) => {
  const ruleIds = await lintSource(filePath, source);
  return ruleIds.filter((ruleId) => ruleId === RULE);
};

describe("raw design values in apps", () => {
  it.each(["#fff", "#ffff", "#1a2B3c", "#1a2b3c80", "1px solid #000"])(
    "rejects the hex color in %s",
    async (value) => {
      expect(await findings(string(value))).toEqual([RULE]);
    },
  );

  it.each([
    "rgb(255 255 255)",
    "rgba(0, 0, 0, 0.5)",
    "hsl(210 40% 98%)",
    "hsla(210, 40%, 98%, 0.5)",
    "oklch(0.5 0.17 252)",
    "0 1px 2px OKLCH(0 0 0 / 10%)",
  ])("rejects the color function in %s", async (value) => {
    expect(await findings(string(value))).toEqual([RULE]);
  });

  it.each([
    ["a hex color", "`1px solid #fff`"],
    ["a color function with interpolated channels", "`rgb(${r} 0 0)`"],
    ["a hex color after an interpolation", "`${width} solid #000`"],
  ])("rejects %s in a template literal", async (_, template) => {
    const source = `export const border = (r: number, width: string) => ${template};\n`;

    expect(await findings(source)).toEqual([RULE]);
  });

  it("rejects a color in a JSX attribute", async () => {
    const source = 'export const Dot = () => <circle fill="#fff" />;\n';

    expect(await findings(source)).toEqual([RULE]);
  });

  it.each([
    ["a JSX href", 'export const Jump = () => <a href="#add">Add</a>;'],
    ["a braced href", 'export const Jump = () => <a href={"#add"}>Add</a>;'],
    ["a template href", "export const Jump = () => <a href={`#add`}>Add</a>;"],
    ["an href property", 'export const link = { href: "#add" };'],
  ])("accepts a link anchor in %s", async (_, source) => {
    expect(await findings(`${source}\n`)).toEqual([]);
  });

  it.each([
    ["a constant", 'export const value = "#add";'],
    ["another attribute", 'export const Dot = () => <circle fill="#add" />;'],
    ["a color property", 'export const style = { color: "#add" };'],
    [
      "an href that holds more than the anchor",
      "export const Icon = () => <a href=\"data:image/svg+xml,<svg fill='#add'/>\" />;",
    ],
  ])("still rejects #add in %s", async (_, source) => {
    expect(await findings(`${source}\n`)).toEqual([RULE]);
  });

  it.each([
    "/docs#add",
    "/#faq",
    "#dead-end",
    "#section",
    "&#8226;",
    "toRgb(value)",
    "color-mix(in oklch, var(--primary), transparent)",
  ])("accepts %s, which is not a color", async (value) => {
    expect(await findings(string(value))).toEqual([]);
  });
});

describe("arbitrary Tailwind values in apps", () => {
  it.each([
    "p-[13px]",
    "-mt-[3px]",
    "rounded-[7px]",
    "text-[13px]",
    "grid-cols-[1fr_auto]",
    "w-[calc(100%-1rem)]",
    "bg-[url(https://example.com/a.png)]",
    "!p-[13px]",
    "p-[13px]!",
    "w-[13px]/50",
    "md:hover:p-[13px]",
    "data-[state=open]:p-[13px]",
    "flex p-[13px] gap-sm",
  ])("rejects %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([RULE]);
  });

  it.each([
    "[padding:13px]",
    "[mask-type:luminance]",
    "[--gutter:13px]",
    "[-webkit-line-clamp:3]",
    "hover:[padding:13px]",
    "![padding:13px]",
    "[padding:13px]!",
  ])("rejects the arbitrary property %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([RULE]);
  });

  it.each([
    "bg-primary/[0.15]",
    "bg-primary/[.15]",
    "bg-primary/[15%]",
    "bg-primary/[var(--alpha)]",
    "bg-(--brand)/[0.15]",
    "text-body-md/[1.7]",
    "hover:bg-primary/[0.15]",
    "!bg-primary/[0.15]",
    "bg-primary/[0.15]!",
  ])("rejects the bracketed modifier in %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([RULE]);
  });

  it.each([
    "max-[600px]:hidden",
    "min-[600px]:flex",
    "md:max-[600px]:hidden",
    "not-max-[600px]:flex",
    "@max-[600px]:flex",
    "@min-[600px]:flex",
    "@[600px]:flex",
    "@max-[600px]/sidebar:flex",
    "[@media(min-width:900px)]:flex",
    "[@container(width>=30rem)]:flex",
    "max-[600px]:",
  ])("rejects the bracketed breakpoint in %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([RULE]);
  });

  it("reports every arbitrary value in a class string", async () => {
    expect(await findings(string("p-[13px] m-[7px]"))).toEqual([RULE, RULE]);
  });

  it.each([
    ["a className", 'export const Card = () => <div className="p-[13px]" />;'],
    [
      "a cn() call",
      'declare const cn: (...classes: string[]) => string;\nexport const classes = cn("p-[13px]");',
    ],
    [
      "an object key",
      'export const classes = (isOpen: boolean) => ({ "p-[13px]": isOpen });',
    ],
    [
      "a template literal",
      "export const classes = (width: number) => `flex w-[${width}px]`;",
    ],
  ])("rejects one in %s", async (_, source) => {
    expect(await findings(`${source}\n`)).toEqual([RULE]);
  });

  it.each([
    "bg-primary p-md",
    "rounded-lg text-sm focus-visible:ring-ring/50",
    "w-(--sidebar-width)",
    // Brackets in a variant select an element; they set no design value.
    "data-[state=open]:bg-muted",
    "has-[>svg]:px-sm",
    "[&_svg]:size-4",
    "[&:hover]:p-md",
    "supports-[display:grid]:flex",
    "[@media(prefers-reduced-motion:reduce)]:hidden",
    "max-md:hidden @max-md:flex",
    // Not class names.
    "/blog/post-[slug]",
    "[a-z]+-[0-9]",
    "items[0]",
    "[a-z:]",
    "[::1]",
    "api-keys/[id]",
    "blog-posts/[...slug]",
    "blog-posts/[[...slug]]",
  ])("accepts %s", async (classes) => {
    expect(await findings(string(classes))).toEqual([]);
  });

  it("accepts them in a package", async () => {
    const filePath = "packages/shared/src/utils/theme.util.ts";

    expect(await findings(string("p-[13px]"), filePath)).toEqual([]);
  });
});

describe("the raw design value message", () => {
  it.each([
    ["#fff", "color"],
    ["oklch(0 0 0)", "color"],
    ["bg-[#fff]", "color"],
    ["text-[#fff]", "color"],
    ["bg-[var(--brand)]", "color"],
    ["p-[13px]", "spacing"],
    ["-mt-[3px]", "spacing"],
    ["gap-x-[3px]", "spacing"],
    ["max-w-[700px]", "spacing"],
    ["rounded-t-[7px]", "radius"],
    ["text-[13px]", "typography"],
    ["leading-[1.7]", "typography"],
    ["[padding:13px]", "spacing"],
    ["[margin-inline-start:3px]", "spacing"],
    ["[max-width:700px]", "spacing"],
    ["[border-radius:7px]", "radius"],
    ["[font-size:13px]", "typography"],
    ["[line-height:1.7]", "typography"],
    ["[color:red]", "color"],
    ["[background-color:red]", "color"],
  ])("for %s points to a %s Brand token", async (value, kind) => {
    const messages = await lintMessages(APP_FILE, string(value));
    const ours = messages.filter(({ ruleId }) => ruleId === RULE);

    expect(ours).not.toHaveLength(0);
    for (const { message } of ours) {
      expect(message).toContain(`Use a ${kind} Brand token`);
    }
  });

  it("points a bracketed modifier to the scale", async () => {
    const [message] = await lintMessages(APP_FILE, string("bg-primary/[0.15]"));

    expect(message?.message).toContain("`bg-primary/[0.15]`");
    expect(message?.message).toContain("such as `bg-primary/15`");
  });

  it("points a bracketed breakpoint to the named ones", async () => {
    const [message] = await lintMessages(
      APP_FILE,
      string("max-[600px]:hidden"),
    );

    expect(message?.message).toContain("`max-[600px]:hidden`");
    expect(message?.message).toContain("such as `max-md:`");
  });

  it("points to DESIGN.md when no kind of token matches", async () => {
    const [message] = await lintMessages(APP_FILE, string("z-[100]"));

    expect(message?.message).toContain("Use a Brand token");
    expect(message?.message).toContain("DESIGN.md");
  });
});

describe("shadcn's copies in the shared UI folder", () => {
  const COPY = "apps/web/common/components/ui/badge.tsx";

  it.each([
    "focus-visible:ring-[3px]",
    "w-[calc(100%-1rem)]",
    "[--cell-size:2rem]",
    "bg-primary/[0.15]",
    "max-[600px]:hidden",
  ])("may keep %s", async (classes) => {
    expect(await findings(string(classes), COPY)).toEqual([]);
  });

  it.each([
    "#fff",
    "oklch(0.5 0.17 252)",
    "bg-[#fff]",
    "shadow-[0_0_0_1px_rgb(0_0_0)]",
    "shadow-[0_0_0_1px_#000]",
    "[color:hsl(0_0%_0%)]",
    "[&_line[stroke='#ccc']]:stroke-border",
  ])("may not hold the raw color in %s", async (classes) => {
    expect(await findings(string(classes), COPY)).toEqual([RULE]);
  });

  it.each([
    "apps/web/common/components/features/badge.tsx",
    "apps/web/common/utils/badge.util.ts",
    "apps/web/modules/chat/components/ui/badge.tsx",
  ])("is the only place for bracketed sizes, not %s", async (filePath) => {
    expect(await findings(string("p-[13px]"), filePath)).toEqual([RULE]);
  });
});

describe("raw design values outside apps", () => {
  it.each(["#fff", "rgb(0 0 0)", "hsl(0 0% 0%)", "oklch(0 0 0)"])(
    "accepts %s in a package",
    async (value) => {
      const filePath = "packages/shared/src/utils/theme.util.ts";

      expect(await findings(string(value), filePath)).toEqual([]);
    },
  );

  it("leaves the generated brand output alone", async () => {
    const filePath = "packages/brand/dist/react-native-tokens.ts";

    expect(await findings(string("#fff"), filePath)).toEqual([]);
  });
});
