import type { HighlighterCore, ThemeRegistrationRaw } from "shiki/core";

export interface HighlightedToken {
  content: string;
  color: string | undefined;
}

export type HighlightedLine = readonly HighlightedToken[];

const THEME_NAME = "sahm";

/**
 * Every color points at a generated Brand token CSS variable, so `.dark` and a
 * rebrand in DESIGN.md update syntax colors with zero code edits.
 */
const SAHM_THEME: ThemeRegistrationRaw = {
  name: THEME_NAME,
  type: "light",
  settings: [
    {
      settings: {
        foreground: "var(--color-on-code)",
        background: "var(--color-code-bg)",
      },
    },
    {
      scope: ["comment", "punctuation.definition.comment"],
      settings: { foreground: "var(--color-syntax-comment)" },
    },
    {
      scope: [
        "keyword",
        "storage.type",
        "storage.modifier",
        "constant.language.boolean",
        "constant.language.null",
        "constant.language.undefined",
        "entity.name.tag",
      ],
      settings: { foreground: "var(--color-syntax-keyword)" },
    },
    {
      scope: ["string", "punctuation.definition.string"],
      settings: { foreground: "var(--color-syntax-string)" },
    },
    {
      scope: ["constant.numeric", "constant.character", "constant.other"],
      settings: { foreground: "var(--color-syntax-number)" },
    },
    {
      scope: [
        "entity.name.function",
        "support.function",
        "variable.function",
        "meta.function-call entity.name.function",
      ],
      settings: { foreground: "var(--color-syntax-function)" },
    },
    {
      scope: [
        "entity.name.type",
        "entity.name.class",
        "support.type",
        "support.class",
        "entity.other.inherited-class",
        "entity.other.attribute-name",
        "support.type.property-name",
      ],
      settings: { foreground: "var(--color-syntax-type)" },
    },
  ],
};

interface ShikiRuntime {
  highlighter: HighlighterCore;
  bundledLanguages: Record<string, () => Promise<unknown>>;
}

let runtimePromise: Promise<ShikiRuntime> | null = null;
const loadingLanguages = new Map<string, Promise<boolean>>();

const getShikiRuntime = (): Promise<ShikiRuntime> => {
  runtimePromise ??= Promise.all([
    import("shiki/core"),
    import("shiki/engine/javascript"),
    import("shiki/langs"),
  ]).then(
    async ([
      { createHighlighterCore },
      { createJavaScriptRegexEngine },
      { bundledLanguages },
    ]) => {
      const highlighter = await createHighlighterCore({
        themes: [SAHM_THEME],
        langs: [],
        engine: createJavaScriptRegexEngine({ forgiving: true }),
      });

      return {
        highlighter,
        bundledLanguages: bundledLanguages as Record<
          string,
          () => Promise<unknown>
        >,
      };
    },
  );

  return runtimePromise;
};

const ensureLanguageLoaded = (
  runtime: ShikiRuntime,
  language: string,
): Promise<boolean> => {
  const existing = loadingLanguages.get(language);
  if (existing) {
    return existing;
  }

  const loader = runtime.bundledLanguages[language];
  if (!loader) {
    return Promise.resolve(false);
  }

  const pending = runtime.highlighter
    .loadLanguage(
      loader as Parameters<HighlighterCore["loadLanguage"]>[0],
    )
    .then(() => true)
    .catch(() => false);

  loadingLanguages.set(language, pending);
  return pending;
};

/**
 * Highlights `code` in `language` using Shiki's JS engine and Sahm's Brand
 * tokens. Returns `null` for an empty or unknown language so callers stay on
 * plain monospaced text.
 */
export const highlightCode = async (
  code: string,
  language: string | undefined,
): Promise<readonly HighlightedLine[] | null> => {
  const normalized = language?.trim().toLowerCase();
  if (!normalized) {
    return null;
  }

  try {
    const runtime = await getShikiRuntime();
    const isLoaded = await ensureLanguageLoaded(runtime, normalized);
    if (!isLoaded) {
      return null;
    }

    const lines = runtime.highlighter.codeToTokensBase(code, {
      lang: normalized,
      theme: THEME_NAME,
    });

    return lines.map((line) =>
      line.map((token) => ({
        content: token.content,
        color:
          token.color && token.color !== "var(--color-on-code)"
            ? token.color
            : undefined,
      })),
    );
  } catch {
    return null;
  }
};
