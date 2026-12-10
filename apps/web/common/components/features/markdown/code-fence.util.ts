import type { MarkdownElementProps } from "@sahm/markdown/react";

export interface ExtractedCodeBlock {
  code: string;
  language: string | undefined;
}

const LANGUAGE_PREFIX = "language-";
const OPENING_FENCE = /^ {0,3}(`{3,}|~{3,})/;

const readClassNames = (raw: unknown): string[] => {
  if (Array.isArray(raw)) {
    return raw.filter((item): item is string => typeof item === "string");
  }
  if (typeof raw === "string") {
    return raw.split(/\s+/);
  }
  return [];
};

/** Reads the code text and optional language from a `<pre>` HAST node. */
export const extractCodeBlock = (
  node: MarkdownElementProps["node"],
): ExtractedCodeBlock => {
  const [child] = node?.children ?? [];
  if (child?.type !== "element") {
    return { code: "", language: undefined };
  }

  const rawCode = child.children
    .map((grandchild) => (grandchild.type === "text" ? grandchild.value : ""))
    .join("");
  const code = rawCode.replace(/\n$/, "");

  const languageClass = readClassNames(child.properties?.className).find(
    (name) => name.startsWith(LANGUAGE_PREFIX),
  );
  const language = languageClass
    ? languageClass.slice(LANGUAGE_PREFIX.length).trim() || undefined
    : undefined;

  return { code, language };
};

/**
 * Whether the fenced code block in `source` has received its closing fence.
 * Indented or nested code blocks (whose Block doesn't open with a fence) are
 * treated as closed once the Block is no longer the Live block.
 */
export const isFenceClosed = (source: string, isLive: boolean): boolean => {
  const lines = source.split(/\r?\n/);
  const openingIndex = lines.findIndex((line) => line.trim() !== "");
  if (openingIndex === -1) {
    return !isLive;
  }

  const openingMatch = OPENING_FENCE.exec(lines[openingIndex] ?? "");
  if (!openingMatch?.[1]) {
    return !isLive;
  }

  const fence = openingMatch[1];
  const fenceChar = fence.charAt(0);
  const closingPattern = new RegExp(
    `^ {0,3}${fenceChar}{${fence.length},}[ \\t]*$`,
  );

  for (let index = openingIndex + 1; index < lines.length; index += 1) {
    if (closingPattern.test(lines[index] ?? "")) {
      return true;
    }
  }

  return false;
};
