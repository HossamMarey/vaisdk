import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { compile } from "tailwindcss";
import ts from "typescript";
import { describe, expect, it } from "vitest";

import { buildBrand } from "./index.ts";

const DESIGN_MD = readFileSync(
  new URL("../../../DESIGN.md", import.meta.url),
  "utf8",
);

const HEADER = "/* GENERATED from DESIGN.md — do not edit */\n";

describe("the real DESIGN.md", () => {
  const result = buildBrand(DESIGN_MD);

  it("builds", () => {
    expect(result.ok).toBe(true);
  });

  it("produces all six generated files", () => {
    expect(Object.keys(result.files).sort()).toEqual([
      "components.ts",
      "motion.ts",
      "shadcn.css",
      "theme.css",
      "tokens.json",
      "tokens.ts",
    ]);
  });

  it("produces a Tailwind v4 theme with the generated header", () => {
    const theme = result.files["theme.css"];

    expect(theme?.startsWith(HEADER)).toBe(true);
    expect(theme).toContain("@theme {");
    expect(theme).toContain("--spacing-message-max-width: 720px;");
    expect(theme).toContain("--leading-display: 1.15;");
  });
});

/** The real DESIGN.md with one color token set to a known value. */
const withColor = (designMd: string, token: string, value: string) =>
  designMd.replace(
    new RegExp(`^  ${token}: .*$`, "m"),
    () => `  ${token}: "${value}"`,
  );

describe("the DTCG tokens", () => {
  const json =
    buildBrand(withColor(DESIGN_MD, "primary", "#112233")).files[
      "tokens.json"
    ] ?? "";

  it("start with the generated header", () => {
    expect(
      json.startsWith(
        '{\n  "$description": "GENERATED from DESIGN.md — do not edit. Calm, precise,',
      ),
    ).toBe(true);
  });

  it("hold the Brand tokens in the W3C design tokens format", () => {
    expect(JSON.parse(json)).toMatchObject({
      $schema: "https://www.designtokens.org/schemas/2025.10/format.json",
      color: { primary: { $value: { hex: "#112233" } } },
      spacing: { md: { $value: { value: 12, unit: "px" } } },
    });
  });
});

/** The value a generated TypeScript module exports under `name`. */
const loadExport = async (source: string, name: string) => {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext },
  });
  const url = `data:text/javascript,${encodeURIComponent(outputText)}`;

  return (await import(/* @vite-ignore */ url))[name];
};

describe("the React Native tokens", async () => {
  const source =
    buildBrand(withColor(DESIGN_MD, "primary", "#112233")).files["tokens.ts"] ??
    "";
  const tokens = await loadExport(source, "tokens");

  it("start with the generated header", () => {
    expect(source.startsWith(HEADER)).toBe(true);
  });

  it("hold colors as hex", () => {
    expect(tokens.colors.primary).toBe("#112233");

    for (const color of Object.values(tokens.colors)) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("hold spacing and radii as pixel numbers", () => {
    expect(tokens.spacing.md).toBe(12);
    expect(tokens.rounded.full).toBe(9999);

    for (const value of Object.values({
      ...tokens.spacing,
      ...tokens.rounded,
    })) {
      expect(value).toEqual(expect.any(Number));
    }
  });

  it("turn rem and em type values into pixels at a 16px base", () => {
    // 2.25rem, with a line height of 1.15 and -0.025em of letter spacing.
    expect(tokens.typography.display).toEqual({
      fontFamily: "IBM Plex Sans",
      fontSize: 36,
      fontWeight: 600,
      lineHeight: 41.4,
      letterSpacing: -0.9,
    });
  });

  it("have no oklch() or rem left", () => {
    expect(source).not.toMatch(/oklch|\drem/);
  });

  it.each([
    // [lineHeight in DESIGN.md, pixels at the 36px display size]
    ['"1.5"', 54],
    ["40px", 40],
    ["3rem", 48],
    ["1.25em", 45],
  ])("turn a line height of %s into pixels", async (lineHeight, pixels) => {
    const designMd = DESIGN_MD.replace(
      'lineHeight: "1.15"',
      `lineHeight: ${lineHeight}`,
    );
    const built = buildBrand(designMd).files["tokens.ts"] ?? "";

    expect((await loadExport(built, "tokens")).typography.display).toEqual(
      expect.objectContaining({ lineHeight: pixels }),
    );
  });
});

describe("a DESIGN.md with a size that has no pixel value", () => {
  it.each([
    ["spacing.xs", "  xs: 4px", "  xs: 5%"],
    ["rounded.sm", "  sm: 6px", "  sm: 2em"],
  ])("does not build, and names %s", (path, line, replacement) => {
    const result = buildBrand(DESIGN_MD.replace(line, replacement));

    expect(result.ok).toBe(false);
    expect(result.files).toEqual({});
    expect(result.findings).toContainEqual(
      expect.objectContaining({ severity: "error", path }),
    );
  });
});

describe("the component tokens", async () => {
  const source =
    buildBrand(withColor(DESIGN_MD, "primary", "#112233")).files[
      "components.ts"
    ] ?? "";
  const components = await loadExport(source, "components");

  it("start with the generated header", () => {
    expect(source.startsWith(HEADER)).toBe(true);
  });

  it("resolve every reference to its value, in pixels", () => {
    // button-primary points at colors, rounded, spacing and typography tokens.
    expect(components["button-primary"]).toEqual({
      backgroundColor: "#112233",
      textColor: expect.stringMatching(/^#[0-9a-f]{6}$/),
      typography: {
        fontFamily: "IBM Plex Sans",
        fontSize: 13,
        fontWeight: 500,
        lineHeight: 17.55,
        letterSpacing: 0,
      },
      rounded: 9999,
      padding: 12,
      height: 36,
    });
    expect(source).not.toMatch(/\{(colors|typography|rounded|spacing)\./);
  });

  it("keep each state as its own entry", () => {
    expect(Object.keys(components)).toEqual(
      expect.arrayContaining([
        "button-primary-hover",
        "button-primary-pressed",
      ]),
    );
  });

  it("keep a size with no pixel value as written", async () => {
    const designMd = DESIGN_MD.replace("    height: 36px", "    height: 100%");
    const built = buildBrand(designMd).files["components.ts"] ?? "";

    expect(
      (await loadExport(built, "components"))["button-primary"].height,
    ).toBe("100%");
  });
});

describe("the generated TypeScript", () => {
  it("compiles under the workspace's strict settings", () => {
    const { files } = buildBrand(DESIGN_MD);
    const directory = mkdtempSync(join(tmpdir(), "sahm-brand-"));

    try {
      const paths = ["tokens.ts", "components.ts", "motion.ts"].map((name) => {
        const path = join(directory, name);
        expect(files[name]).toBeDefined();
        writeFileSync(path, files[name] ?? "");
        return path;
      });
      const config = ts.getParsedCommandLineOfConfigFile(
        fileURLToPath(import.meta.resolve("@sahm/config/tsconfig/base.json")),
        {},
        { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} },
      );
      expect(config?.options.strict).toBe(true);

      const program = ts.createProgram(paths, config?.options ?? {});

      expect(
        ts
          .getPreEmitDiagnostics(program)
          .map((diagnostic) =>
            ts.flattenDiagnosticMessageText(diagnostic.messageText, " "),
          ),
      ).toEqual([]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });
});

/** The declarations inside the first block that opens with `selector {`. */
const blockOf = (css: string, selector: string) => {
  const start = css.indexOf(`\n${selector} {`);
  expect(start).toBeGreaterThan(-1);

  return css.slice(start, css.indexOf("\n}", start));
};

describe("the shadcn variables", () => {
  const designMd = withColor(
    withColor(DESIGN_MD, "primary", "#112233"),
    "primary-dark",
    "#445566",
  );
  const shadcn = buildBrand(designMd).files["shadcn.css"] ?? "";

  it("start with the generated header", () => {
    expect(shadcn.startsWith(HEADER)).toBe(true);
  });

  it("put the light Brand tokens in the default scope", () => {
    const light = blockOf(shadcn, ":root");

    expect(light).toContain("--primary: #112233;");
    expect(light).toContain("--ring: #112233;");
    expect(light).not.toContain("#445566");
  });

  it("put the -dark Brand tokens under .dark", () => {
    const dark = blockOf(shadcn, ".dark");

    expect(dark).toContain("--primary: #445566;");
    expect(dark).toContain("--ring: #445566;");
    expect(dark).not.toContain("#112233");
  });

  it("set every variable shadcn expects, in both scopes", () => {
    // From https://ui.shadcn.com/r/colors/neutral.json
    const colorVariables = [
      "background",
      "foreground",
      "card",
      "card-foreground",
      "popover",
      "popover-foreground",
      "primary",
      "primary-foreground",
      "secondary",
      "secondary-foreground",
      "muted",
      "muted-foreground",
      "accent",
      "accent-foreground",
      "destructive",
      "border",
      "input",
      "ring",
      "chart-1",
      "chart-2",
      "chart-3",
      "chart-4",
      "chart-5",
      "sidebar",
      "sidebar-foreground",
      "sidebar-primary",
      "sidebar-primary-foreground",
      "sidebar-accent",
      "sidebar-accent-foreground",
      "sidebar-border",
      "sidebar-ring",
    ];

    for (const variable of colorVariables) {
      const declaration = new RegExp(`--${variable}: #[0-9a-f]{6};`);

      expect(blockOf(shadcn, ":root")).toMatch(declaration);
      expect(blockOf(shadcn, ".dark")).toMatch(declaration);
    }

    expect(blockOf(shadcn, ":root")).toContain("--radius: 10px;");
  });

  it("expose the variables as Tailwind colors", () => {
    const theme = blockOf(shadcn, "@theme inline");

    expect(theme).toContain("--color-primary: var(--primary);");
    expect(theme).toContain(
      "--color-primary-foreground: var(--primary-foreground);",
    );
  });
});

describe("the Tailwind colors in dark mode", () => {
  const designMd = withColor(
    withColor(DESIGN_MD, "success", "#112233"),
    "success-dark",
    "#445566",
  );
  const theme = buildBrand(designMd).files["theme.css"] ?? "";

  it("give a color its -dark value under .dark", () => {
    expect(blockOf(theme, ".dark")).toContain("--color-success: #445566;");
    expect(blockOf(theme, "@theme")).toContain("--color-success: #112233;");
  });

  it("switch every color that has a -dark Brand token, and no other", () => {
    const switched = [
      ...blockOf(theme, ".dark").matchAll(/--color-([\w-]+):/g),
    ].map(([, name]) => name);

    // Every color in DESIGN.md has a -dark token.
    expect(switched.sort()).toEqual([
      "accent",
      "border",
      "citation",
      "code-bg",
      "danger",
      "find-current",
      "find-match",
      "on-accent",
      "on-citation",
      "on-code",
      "on-find-current",
      "on-find-match",
      "on-primary",
      "on-surface",
      "on-surface-muted",
      "primary",
      "primary-hover",
      "primary-pressed",
      "success",
      "surface",
      "surface-elevated",
      "surface-muted",
      "syntax-comment",
      "syntax-function",
      "syntax-keyword",
      "syntax-number",
      "syntax-string",
      "syntax-type",
      "warning",
    ]);
  });
});

/** The CSS Tailwind builds for `classes`, with the generated theme on top. */
const compileClasses = async (theme: string, classes: string[]) => {
  const tailwind = (path: string) =>
    readFileSync(
      fileURLToPath(import.meta.resolve(`tailwindcss/${path}`)),
      "utf8",
    );
  const { build } = await compile(
    [
      "@layer theme, base, components, utilities;",
      `@layer theme { ${tailwind("theme.css")} }`,
      "@layer utilities { @tailwind utilities; }",
      theme,
    ].join("\n"),
  );

  return build(classes);
};

/** What a utility's `property` comes to, with its CSS variables followed. */
const valueOf = (css: string, className: string, property: string) => {
  const rule = css.slice(css.indexOf(`.${className} {`));
  const declared = rule.match(new RegExp(`\\s${property}: ([^;]+);`))?.[1];

  const follow = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/, (_, name) =>
      follow(css.match(new RegExp(`\\s${name}: ([^;]+);`))?.[1] ?? name),
    );

  // `var(--tw-leading, …)` is what another utility may set; alone, its fallback.
  return declared === undefined
    ? undefined
    : follow(declared.replace(/^var\(--tw-[\w-]+, (.+)\)$/, "$1"));
};

describe("Tailwind's named widths", async () => {
  const theme = buildBrand(DESIGN_MD).files["theme.css"] ?? "";
  // Tailwind's own, from https://tailwindcss.com/docs/max-width
  const widths = [
    ["xs", "20rem"],
    ["sm", "24rem"],
    ["md", "28rem"],
    ["lg", "32rem"],
    ["xl", "36rem"],
    ["2xl", "42rem"],
    ["3xl", "48rem"],
  ] as const;
  const css = await compileClasses(theme, [
    ...widths.map(([name]) => `max-w-${name}`),
    "max-w-message-max-width",
    "w-sm",
    "min-w-sm",
    "p-sm",
    "gap-2xl",
  ]);

  it.each(widths)("keep their usual width in max-w-%s", (name, width) => {
    expect(valueOf(css, `max-w-${name}`, "max-width")).toBe(width);
  });

  it.each([
    ["p-sm", "padding", "8px"],
    ["gap-2xl", "gap", "32px"],
    ["w-sm", "width", "8px"],
    ["min-w-sm", "min-width", "8px"],
    ["max-w-message-max-width", "max-width", "720px"],
  ])("leave %s on the Brand spacing", (className, property, value) => {
    expect(valueOf(css, className, property)).toBe(value);
  });
});

/** What the theme sets again on an element that matches `selector`. */
const setOn = (theme: string, selector: string) => {
  const start = theme.indexOf(`${selector} {`);

  return start < 0 ? "" : theme.slice(start, theme.indexOf("}", start));
};

describe("Tailwind's text sizes, which shadcn uses", async () => {
  const theme = buildBrand(DESIGN_MD).files["theme.css"] ?? "";
  const css = await compileClasses(theme, [
    "text-xs",
    "text-sm",
    "text-base",
    "text-lg",
  ]);
  const arabic = setOn(theme, ":where([lang]:lang(ar))");
  const other = setOn(theme, ":where([lang]:not(:lang(ar)))");

  // [utility, Brand type, size, line height, Arabic size, Arabic line height]
  const sizes = [
    ["text-xs", "label", "0.8125rem", "1.35", "0.875rem", "1.55"],
    ["text-sm", "body-sm", "0.8125rem", "1.5", "0.875rem", "1.7"],
    ["text-base", "body-md", "0.9375rem", "1.6", "1rem", "1.8"],
    ["text-lg", "heading-md", "1.125rem", "1.35", "1.1875rem", "1.5"],
  ] as const;

  it.each(sizes)("draw %s as %s", (utility, _, size, lineHeight) => {
    expect(valueOf(css, utility, "font-size")).toBe(size);
    expect(valueOf(css, utility, "line-height")).toBe(lineHeight);
  });

  it.each(sizes)(
    "draw %s as %s-ar where the nearest lang is Arabic",
    (utility, _, _size, _lineHeight, size, lineHeight) => {
      expect(arabic).toContain(`--${utility}: ${size};`);
      expect(arabic).toContain(`--${utility}--line-height: ${lineHeight};`);
    },
  );

  it.each(sizes)(
    "draw %s as %s again where another lang sits inside Arabic",
    (utility, _, size, lineHeight) => {
      expect(other).toContain(`--${utility}: ${size};`);
      expect(other).toContain(`--${utility}--line-height: ${lineHeight};`);
    },
  );

  it("follow DESIGN.md", async () => {
    const designMd = DESIGN_MD.replace(
      /(\n {2}body-sm:\n.*\n {4}fontSize: ).*/,
      "$10.7rem",
    );
    const built = buildBrand(designMd).files["theme.css"] ?? "";

    expect(
      valueOf(await compileClasses(built, ["text-sm"]), "text-sm", "font-size"),
    ).toBe("0.7rem");
  });
});

describe("Tailwind's font names, which shadcn uses", async () => {
  const theme = buildBrand(DESIGN_MD).files["theme.css"] ?? "";
  const css = await compileClasses(theme, [
    "font-sans",
    "font-heading",
    "font-mono",
  ]);

  it.each([
    ["font-sans", "--font-family-ibm-plex-sans", '"IBM Plex Sans"'],
    ["font-heading", "--font-family-ibm-plex-sans", '"IBM Plex Sans"'],
    ["font-mono", "--font-family-jetbrains-mono", '"JetBrains Mono"'],
  ])("draw %s in a Brand font", (utility, variable, family) => {
    expect(valueOf(css, utility, "font-family")).toBe(
      `var(${variable}, ${family})`,
    );
  });

  // A host such as `next/font` sets this variable to the family and a fallback
  // fitted to its size, with no change to the tokens.
  it("lets an app serve each Brand font with a fallback of its own", () => {
    const families = [...theme.matchAll(/--font-(?!weight)[\w-]+: ([^;]+);/g)];

    expect(families.length).toBeGreaterThan(0);
    for (const [, value] of families) {
      expect(value).toMatch(/^var\(--font-family-[a-z-]+, ".+"\)$/);
    }
  });

  it.each(["--font-sans", "--font-heading"])(
    "give %s the Arabic font where the nearest lang is Arabic",
    (variable) => {
      expect(setOn(theme, ":where([lang]:lang(ar))")).toContain(
        `${variable}: var(--font-family-ibm-plex-sans-arabic, "IBM Plex Sans Arabic");`,
      );
    },
  );
});

describe("a DESIGN.md without a Brand type Tailwind's names need", () => {
  it.each(["label", "body-sm-ar", "heading-md", "code"])(
    "does not build without typography.%s, and names it",
    (name) => {
      const designMd = DESIGN_MD.replace(
        new RegExp(`\\n  ${name}:\\n(    .*\\n)+`),
        "\n",
      )
        // Drop the references to it, so the missing token is the only problem.
        .replaceAll(`"{typography.${name}}"`, '"{typography.body-lg}"');

      const result = buildBrand(designMd);

      expect(result.ok).toBe(false);
      expect(result.files).toEqual({});
      expect(result.findings).toContainEqual(
        expect.objectContaining({
          severity: "error",
          path: `typography.${name}`,
        }),
      );
    },
  );
});

describe("a DESIGN.md with a broken reference", () => {
  const result = buildBrand(
    DESIGN_MD.replace('"{colors.primary}"', '"{colors.x}"'),
  );

  it("does not build", () => {
    expect(result.ok).toBe(false);
  });

  it("says which reference is broken", () => {
    expect(result.findings).toContainEqual(
      expect.objectContaining({
        severity: "error",
        message: expect.stringContaining("{colors.x}"),
      }),
    );
  });

  it("produces no files", () => {
    expect(result.files).toEqual({});
  });
});

describe("a DESIGN.md without a Brand token the shadcn variables need", () => {
  it.each([
    ["colors.on-surface-dark", /^ {2}on-surface-dark: .*\n/m],
    ["rounded.md", /^ {2}md: 10px\n/m],
  ])("does not build without %s, and names it", (path, line) => {
    const designMd = DESIGN_MD.replace(line, "")
      // Drop the references to it, so the missing token is the only problem.
      .replaceAll('"{rounded.md}"', '"{rounded.sm}"');

    const result = buildBrand(designMd);

    expect(result.ok).toBe(false);
    expect(result.files).toEqual({});
    expect(result.findings).toContainEqual(
      expect.objectContaining({ severity: "error", path }),
    );
  });
});

describe("a DESIGN.md whose front matter cannot be parsed", () => {
  // One closing quote deleted from the real file.
  const result = buildBrand(
    DESIGN_MD.replace('"oklch(0.50 0.17 252)"', '"oklch(0.50 0.17 252)'),
  );

  it("does not build", () => {
    expect(result.ok).toBe(false);
    expect(result.files).toEqual({});
  });

  it("reports the YAML problem as the one error", () => {
    expect(
      result.findings.filter((finding) => finding.severity === "error"),
    ).toEqual([
      expect.objectContaining({
        message: expect.stringContaining('Missing closing "quote'),
      }),
    ]);
  });
});

describe("a DESIGN.md with low contrast", () => {
  it("still builds, and reports the contrast warning", () => {
    const result = buildBrand(withColor(DESIGN_MD, "on-primary", "#0062bf"));

    expect(result.ok).toBe(true);
    expect(result.findings).toContainEqual(
      expect.objectContaining({ severity: "warning", rule: "contrast-ratio" }),
    );
  });
});

describe("DESIGN.alt.md, the alternative brand", () => {
  const original = buildBrand(DESIGN_MD).files;
  const readAlt = () =>
    buildBrand(
      readFileSync(new URL("../../../DESIGN.alt.md", import.meta.url), "utf8"),
    );

  it("builds, with no contrast warnings", () => {
    const { ok, findings } = readAlt();

    expect(ok).toBe(true);
    expect(
      findings.filter((finding) => finding.rule === "contrast-ratio"),
    ).toEqual([]);
  });

  it.each(["theme.css", "shadcn.css"])("gives a different %s", (name) => {
    const alternative = readAlt().files[name];

    expect(alternative).toBeDefined();
    expect(alternative).not.toBe(original[name]);
  });

  it("changes the primary color, the font and the radius", () => {
    const { files } = readAlt();
    const declaration = (css: string | undefined, variable: string) =>
      css?.match(new RegExp(`${variable}: [^;]+;`))?.[0];

    for (const variable of [
      "--color-primary",
      "--font-body-md",
      "--font-body-md-ar",
      "--radius-md",
    ]) {
      expect(declaration(files["theme.css"], variable)).toBeDefined();
      expect(declaration(files["theme.css"], variable)).not.toBe(
        declaration(original["theme.css"], variable),
      );
    }
  });

  it("names the same Brand tokens, so no app code has to change", async () => {
    const { files } = readAlt();
    const keysOf = async (source: string | undefined, name: string) => {
      const group = await loadExport(source ?? "", name);

      return Object.entries(group).map(([key, value]) => [
        key,
        Object.keys(value as object),
      ]);
    };

    for (const [file, name] of [
      ["tokens.ts", "tokens"],
      ["components.ts", "components"],
      ["motion.ts", "motionTokens"],
    ] as const) {
      expect(await keysOf(files[file], name)).toEqual(
        await keysOf(original[file], name),
      );
    }
  });
});

/** The real DESIGN.md with one line of its `motion:` block replaced. */
const withMotion = (line: RegExp, replacement: string) => {
  const designMd = DESIGN_MD.replace(line, () => replacement);
  expect(designMd).not.toBe(DESIGN_MD);

  return designMd;
};

describe("the motion tokens on the web theme", () => {
  const theme = buildBrand(DESIGN_MD).files["theme.css"] ?? "";

  it.each([
    ["duration-micro", "transition-duration", "150ms"],
    ["duration-enter", "transition-duration", "300ms"],
    ["duration-hero", "transition-duration", "900ms"],
    ["duration-stagger", "transition-duration", "60ms"],
    ["duration-loop", "transition-duration", "1600ms"],
    ["delay-stagger", "transition-delay", "60ms"],
    [
      "ease-standard",
      "transition-timing-function",
      "cubic-bezier(0.4, 0, 0.2, 1)",
    ],
    [
      "ease-enter",
      "transition-timing-function",
      "cubic-bezier(0.22, 1, 0.36, 1)",
    ],
    ["ease-exit", "transition-timing-function", "cubic-bezier(0.4, 0, 1, 1)"],
  ])("give %s its %s", async (className, property, value) => {
    const css = await compileClasses(theme, [className]);

    expect(valueOf(css, className, property)).toBe(value);
  });

  // tw-animate-css's `animate-in` and `animate-out` read these.
  it.each([
    ["duration-enter", "--tw-duration", "var(--transition-duration-enter)"],
    ["ease-enter", "--tw-ease", "var(--ease-enter)"],
  ])(
    "pass %s on to shadcn's animations",
    async (className, property, value) => {
      const css = await compileClasses(theme, [className]);

      expect(css).toContain(`${property}: ${value}`);
    },
  );

  it("time a bare transition with the micro duration and standard easing", async () => {
    const css = await compileClasses(theme, ["transition-colors"]);

    expect(valueOf(css, "transition-colors", "transition-duration")).toBe(
      "150ms",
    );
    expect(
      valueOf(css, "transition-colors", "transition-timing-function"),
    ).toBe("cubic-bezier(0.4, 0, 0.2, 1)");
  });

  it("follow DESIGN.md", async () => {
    const designMd = withMotion(/^ {4}micro: 150ms$/m, "    micro: 123ms");
    const built = buildBrand(designMd).files["theme.css"] ?? "";
    const css = await compileClasses(built, ["duration-micro"]);

    expect(valueOf(css, "duration-micro", "transition-duration")).toBe("123ms");
  });

  // tw-animate-css's `delay-*` reads its own namespace, for `animate-in`.
  it("give an animation the stagger delay too", () => {
    expect(theme).toContain("--animation-delay-stagger: 60ms;");
  });

  it("keep the variables even when no class uses them", async () => {
    const css = await compileClasses(theme, []);

    expect(css).toContain("--ease-enter: cubic-bezier(0.22, 1, 0.36, 1);");
  });
});

/**
 * Where a spring is after `seconds`, stepping its own equation of motion, from
 * 0 and still towards 1.
 */
const integrateSpring = (
  { stiffness, damping }: { stiffness: number; damping: number },
  seconds: number,
) => {
  const step = 1 / 100_000;
  let position = 0;
  let velocity = 0;

  for (let time = 0; time < seconds - step / 2; time += step) {
    velocity += (stiffness * (1 - position) - damping * velocity) * step;
    position += velocity * step;
  }

  return position;
};

const readSpring = (theme: string, name: string) => ({
  duration: Number(
    new RegExp(`--transition-duration-spring-${name}: (\\d+)ms;`).exec(
      theme,
    )?.[1],
  ),
  points:
    new RegExp(`--ease-spring-${name}: linear\\(([^)]*)\\);`)
      .exec(theme)?.[1]
      ?.split(",")
      .map(Number) ?? [],
});

describe("the springs on the web theme", () => {
  const theme = buildBrand(DESIGN_MD).files["theme.css"] ?? "";

  // For entrances that must run with no JavaScript, which the springs of the
  // `motion` library can't.
  it.each([
    ["snappy", { stiffness: 500, damping: 38 }],
    ["gentle", { stiffness: 210, damping: 26 }],
    ["flight", { stiffness: 90, damping: 16 }],
  ])("give %s as a linear() curve and its settle time", (name, spring) => {
    const { duration, points } = readSpring(theme, name);

    expect(points.length).toBeGreaterThan(20);
    expect(points[0]).toBe(0);
    expect(points.at(-1)).toBe(1);
    points.forEach((point, index) => {
      const seconds = (duration / 1000) * (index / (points.length - 1));

      expect(point).toBeCloseTo(integrateSpring(spring, seconds), 2);
    });
    // By then it has arrived, and doesn't move again.
    expect(integrateSpring(spring, duration / 1000)).toBeCloseTo(1, 2);
  });

  it("follow DESIGN.md", () => {
    const designMd = withMotion(
      /^ {6}stiffness: 210$/m,
      "      stiffness: 100",
    );
    const built = buildBrand(designMd).files["theme.css"] ?? "";

    expect(readSpring(built, "gentle").duration).toBeGreaterThan(
      readSpring(theme, "gentle").duration,
    );
  });
});

describe("a DESIGN.md with a Motion token missing or unreadable", () => {
  it.each([
    ["motion.durations.hero", /^ {4}hero: 900ms\r?\n/m, ""],
    ["motion.durations.micro", /^ {4}micro: 150ms$/m, "    micro: 0.15s"],
    ["motion.easings.exit", /^ {4}exit: ".*"$/m, "    exit: ease-in"],
    [
      "motion.easings.enter",
      /^ {4}enter: "cubic.*"$/m,
      '    enter: "cubic-bezier(1.5, 0, 0, 1)"',
    ],
    ["motion.springs.snappy", /^ {6}damping: 38$/m, "      damping: 0"],
    ["motion.springs.flight", /^ {4}flight:$/m, "    swoop:"],
  ])("does not build, and names %s", (path, line, replacement) => {
    const result = buildBrand(withMotion(line, replacement));

    expect(result.ok).toBe(false);
    expect(result.files).toEqual({});
    expect(result.findings).toContainEqual(
      expect.objectContaining({ severity: "error", path }),
    );
  });

  it("is not reported as dropped when it is all there", () => {
    const paths = buildBrand(DESIGN_MD).findings.map(({ path }) => path);

    expect(paths).not.toContain("motion");
  });
});

describe("the Motion tokens for the `motion` library", async () => {
  const source = buildBrand(DESIGN_MD).files["motion.ts"] ?? "";
  const motionTokens = await loadExport(source, "motionTokens");

  it("start with the generated header", () => {
    expect(source.startsWith(HEADER)).toBe(true);
  });

  it("hold durations in seconds", () => {
    expect(motionTokens.durations).toEqual({
      micro: 0.15,
      enter: 0.3,
      hero: 0.9,
      stagger: 0.06,
      loop: 1.6,
    });
  });

  it("hold each easing as its four control points", () => {
    expect(motionTokens.easings.enter).toEqual([0.22, 1, 0.36, 1]);
  });

  it("hold springs ready to pass as a transition", () => {
    expect(motionTokens.springs.gentle).toEqual({
      type: "spring",
      stiffness: 210,
      damping: 26,
      mass: 1,
    });
  });
});

describe("the React Native Motion tokens", async () => {
  const source = buildBrand(DESIGN_MD).files["tokens.ts"] ?? "";
  const { motion } = await loadExport(source, "tokens");

  it("hold durations in milliseconds", () => {
    expect(motion.durations.enter).toBe(300);
    expect(motion.durations.loop).toBe(1600);
  });

  it("hold easings and springs as numbers", () => {
    expect(motion.easings.exit).toEqual([0.4, 0, 1, 1]);
    expect(motion.springs.snappy).toEqual({
      stiffness: 500,
      damping: 38,
      mass: 1,
    });
  });
});
