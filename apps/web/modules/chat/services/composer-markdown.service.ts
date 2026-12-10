/**
 * Draws the composer's Markdown over its plain text, as decorations. The
 * markers around a stretch show while the cursor is by it, and hide when it
 * leaves.
 *
 * Only `composer-editor.service` imports this, so it stays out of the page's
 * first download.
 */
import { Extension } from "@tiptap/core";
import { type EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import {
  HIDDEN_MARKER_CLASS,
  LTR_STYLES,
  SHOWN_MARKER_CLASS,
  SPAN_CLASSES,
} from "../constants/markdown-style.const";
import type { MarkdownStyling } from "../types/markdown-styling.interface";
import { getTextLang } from "../utils/get-text-lang.util";
import { readEditorText } from "../utils/read-editor-text.util";
import { readMarkdownStyling } from "../utils/read-markdown-styling.util";

interface LiveMarkdownState {
  styling: MarkdownStyling;
  decorations: DecorationSet;
}

const key = new PluginKey<LiveMarkdownState>("liveMarkdown");

/** Gives the place in the document of a place in its text. */
const toPositions = (text: string) => {
  const lineBreaks = Array.from(text.matchAll(/\n/g), ({ index }) => index);

  return (offset: number) => {
    let low = 0;
    let high = lineBreaks.length;

    // How many lines end before `offset`.
    while (low < high) {
      const middle = (low + high) >> 1;

      if ((lineBreaks[middle] ?? 0) < offset) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }
    // Each paragraph opens and closes, which takes one more than a line break.
    return offset + low + 1;
  };
};

const decorate = (
  { doc, selection }: EditorState,
  text: string,
  { spans, markers }: MarkdownStyling,
): DecorationSet => {
  const toPosition = toPositions(text);

  return DecorationSet.create(doc, [
    ...spans.map(({ from, to, style }) => {
      // A `lang` of its own, so that its type suits its own letters.
      const lang = LTR_STYLES.has(style)
        ? "en"
        : style === "emphasis"
          ? getTextLang(text.slice(from, to))
          : undefined;

      return Decoration.inline(toPosition(from), toPosition(to), {
        class: SPAN_CLASSES[style],
        ...(LTR_STYLES.has(style) ? { dir: "ltr" } : {}),
        ...(lang ? { lang } : {}),
      });
    }),
    ...markers.map(({ from, to, scope }) => {
      const isByCursor =
        selection.from <= toPosition(scope.to) &&
        selection.to >= toPosition(scope.from);

      return Decoration.inline(toPosition(from), toPosition(to), {
        class: isByCursor ? SHOWN_MARKER_CLASS : HIDDEN_MARKER_CLASS,
      });
    }),
  ]);
};

const createState = (state: EditorState): LiveMarkdownState => {
  const text = readEditorText(state.doc);
  const styling = readMarkdownStyling(text);

  return { styling, decorations: decorate(state, text, styling) };
};

export const LiveMarkdown = Extension.create({
  name: "liveMarkdown",
  addProseMirrorPlugins: () => [
    new Plugin<LiveMarkdownState>({
      key,
      state: {
        init: (_, state) => createState(state),
        apply: (transaction, previous, _, state) =>
          transaction.docChanged || transaction.selectionSet
            ? createState(state)
            : previous,
      },
      props: {
        decorations: (state) => key.getState(state)?.decorations,
      },
    }),
  ],
});
