import { findOpenFence } from "@sahm/markdown";
import type { MarkdownElementProps } from "@sahm/markdown/react";

export interface ExtractedCodeBlock {
  code: string;
  language: string | undefined;
}

const LANGUAGE_PREFIX = "language-";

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

/** Whether a `<pre>` holds the TeX of math that couldn't be drawn. */
export const isMathSource = (node: MarkdownElementProps["node"]): boolean => {
  const [child] = node?.children ?? [];

  return child?.type === "element" && Boolean(child.properties.dataTex);
};

/**
 * Whether the code block `node` draws has its whole code: only the fence that
 * the Block's Markdown ends inside is still open. That goes for a fence in a
 * list or quote too, whether the Block is still live or not.
 */
export const isFenceClosed = (
  source: string,
  node: MarkdownElementProps["node"],
): boolean => {
  const openFence = findOpenFence(source);

  return (
    openFence === undefined || (node?.position?.start.offset ?? 0) < openFence
  );
};
