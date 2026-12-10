import type { ElementContent } from "hast";
import type { Options } from "remark-rehype";

type TextHandler = NonNullable<NonNullable<Options["handlers"]>["text"]>;

/** A line's end, with the spaces on both sides of it. */
const LINE_END = /[ \t]*(?:\r\n|\r|\n)[ \t]*/;

/**
 * Draws text with every line break it was written with, which Markdown would
 * otherwise show as a space.
 */
export const lineBreakHandler: TextHandler = (_, node) =>
  String(node.value)
    .split(LINE_END)
    .flatMap((line, index): ElementContent[] => {
      const text = { type: "text" as const, value: line };

      return index === 0
        ? [text]
        : [
            { type: "element", tagName: "br", properties: {}, children: [] },
            { type: "text", value: "\n" },
            text,
          ];
    });
