"use client";

import { type ComponentType, useEffect, useState } from "react";

import {
  type MarkdownElementProps,
  useMarkdownBlock,
} from "@sahm/markdown/react";

import { type HighlightedLine, highlightCode } from "@/lib/shiki.lib";

import { ChartBlock } from "./chart-block";
import { CodeBlockView } from "./code-block-view";
import {
  extractCodeBlock,
  isFenceClosed,
  isMathSource,
} from "./code-fence.util";
import { MermaidBlock } from "./mermaid-block";

export interface CodeFenceProps {
  code: string;
  language: string;
  isClosed: boolean;
  isLive: boolean;
}

/**
 * Single branching point for special fenced code languages (such as `chart`
 * and `mermaid`). Add one entry here to register a new fence renderer.
 */
const CUSTOM_CODE_BLOCKS: Partial<
  Record<string, ComponentType<CodeFenceProps>>
> = {
  chart: ChartBlock,
  mermaid: MermaidBlock,
};

type HighlightResult = {
  key: string;
  lines: readonly HighlightedLine[];
};

/**
 * A fenced or indented code block. Shows plain monospaced text while its fence
 * is open and highlights with Shiki once the fence closes.
 */
export const CodeBlock = ({ node }: MarkdownElementProps) => {
  const { source, isLive } = useMarkdownBlock();
  const { code, language } = extractCodeBlock(node);
  const isClosed = isFenceClosed(source, node);
  const normalizedLanguage = language?.toLowerCase();
  const CustomRenderer = normalizedLanguage
    ? CUSTOM_CODE_BLOCKS[normalizedLanguage]
    : undefined;

  const highlightKey =
    !CustomRenderer && isClosed && normalizedLanguage
      ? `${normalizedLanguage}\0${code}`
      : null;

  const [highlight, setHighlight] = useState<HighlightResult | null>(null);

  useEffect(() => {
    if (!highlightKey || !normalizedLanguage) {
      return;
    }

    let isCancelled = false;

    void highlightCode(code, normalizedLanguage).then((lines) => {
      if (!isCancelled && lines) {
        setHighlight({ key: highlightKey, lines });
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [code, highlightKey, normalizedLanguage]);

  if (CustomRenderer && language) {
    return (
      // Find leaves diagrams and charts out, even one that shows as code.
      <div data-find-skip="">
        <CustomRenderer
          code={code}
          language={language}
          isClosed={isClosed}
          isLive={isLive}
        />
      </div>
    );
  }

  const highlightedLines =
    highlight && highlight.key === highlightKey ? highlight.lines : undefined;

  const view = (
    <CodeBlockView
      code={code}
      language={language}
      highlightedLines={highlightedLines}
    />
  );

  // Math that couldn't be drawn is still math, which find leaves out.
  return isMathSource(node) ? <div data-find-skip="">{view}</div> : view;
};
