/**
 * Draws the composer's Markdown over its plain text, as decorations. The
 * markers around a stretch show while the cursor is by it, and hide when it
 * leaves.
 *
 * The drawing holds still while an input method is composing a word, because
 * changing the text around the word can cut it off, and while the mouse button
 * is down, so that nothing moves under the pointer.
 *
 * Only `composer-editor.service` imports this, so it stays out of the page's
 * first download.
 */
import { Extension } from "@tiptap/core";
import { type EditorState, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import {
  BULLET_ATTRIBUTE,
  CODE_FIRST_LINE_CLASS,
  CODE_LAST_LINE_CLASS,
  HIDDEN_MARKER_CLASS,
  LINE_CLASSES,
  LTR_STYLES,
  SHOWN_MARKER_CLASS,
  SPAN_CLASSES,
} from "../constants/markdown-style.const";
import type {
  MarkdownLine,
  MarkdownMarker,
  MarkdownSpan,
  MarkdownStyling,
} from "../types/markdown-styling.interface";
import { getLetterLang } from "../utils/get-letter-lang.util";
import { indexLines } from "../utils/index-lines.util";
import { readEditorText } from "../utils/read-editor-text.util";
import { readMarkdownStyling } from "../utils/read-markdown-styling.util";

interface LiveMarkdownState {
  text: string;
  styling: MarkdownStyling;
  decorations: DecorationSet;
}

const key = new PluginKey<LiveMarkdownState>("liveMarkdown");

/** Just after ProseMirror has finished with a composed word. */
const AFTER_COMPOSITION_MS = 50;

const decorate = (
  { doc, selection }: EditorState,
  text: string,
  { spans, markers, lines }: MarkdownStyling,
): DecorationSet => {
  const { lineAt } = indexLines(text);
  // Each paragraph opens and closes, which takes one more than a line break.
  const toPosition = (offset: number) => offset + lineAt(offset) + 1;

  const decorateSpan = ({ from, to, style }: MarkdownSpan) => {
    const isLtr = LTR_STYLES.has(style);
    // A `lang` of its own, so that its type suits its own letters.
    const lang = isLtr
      ? "en"
      : style === "emphasis"
        ? getLetterLang(text.slice(from, to))
        : undefined;

    return Decoration.inline(toPosition(from), toPosition(to), {
      class: SPAN_CLASSES[style],
      ...(isLtr ? { dir: "ltr" } : {}),
      ...(lang ? { lang } : {}),
    });
  };

  const decorateMarker = ({ from, to, scope, isBullet }: MarkdownMarker) => {
    const isByCursor =
      selection.from <= toPosition(scope.to) &&
      selection.to >= toPosition(scope.from);

    return Decoration.inline(
      toPosition(from),
      toPosition(to),
      isByCursor
        ? { class: SHOWN_MARKER_CLASS }
        : isBullet
          ? { [BULLET_ATTRIBUTE]: "" }
          : { class: HIDDEN_MARKER_CLASS },
    );
  };

  const lineStarts: number[] = [];
  doc.forEach((_, offset) => lineStarts.push(offset));

  const decorateLine = ({ index, kind, isFirst, isLast }: MarkdownLine) => {
    const from = lineStarts[index] ?? 0;
    const classes = [
      LINE_CLASSES[kind],
      kind === "code" && isFirst ? CODE_FIRST_LINE_CLASS : "",
      kind === "code" && isLast ? CODE_LAST_LINE_CLASS : "",
    ];

    return Decoration.node(from, from + doc.child(index).nodeSize, {
      class: classes.filter(Boolean).join(" "),
    });
  };

  return DecorationSet.create(doc, [
    ...spans.map(decorateSpan),
    ...markers.map(decorateMarker),
    ...lines.map(decorateLine),
  ]);
};

const read = (state: EditorState) => {
  const text = readEditorText(state.doc);

  return { text, styling: readMarkdownStyling(text) };
};

const createState = (state: EditorState): LiveMarkdownState => {
  const { text, styling } = read(state);

  return { text, styling, decorations: decorate(state, text, styling) };
};

/**
 * What each line says outside code and addresses, which is what its direction
 * and language go by. Unset for a line of a code block.
 */
export const readLineProse = (state: EditorState): (string | undefined)[] => {
  const { text = "", styling } = key.getState(state) ?? {};
  let prose = text;

  for (const { from, to, style } of styling?.spans ?? []) {
    if (LTR_STYLES.has(style)) {
      const blank = prose.slice(from, to).replace(/[^\n]/g, " ");
      prose = prose.slice(0, from) + blank + prose.slice(to);
    }
  }
  const codeLines = new Set(
    styling?.lines
      .filter(({ kind }) => kind === "code")
      .map(({ index }) => index),
  );

  return prose
    .split("\n")
    .map((line, index) => (codeLines.has(index) ? undefined : line));
};

export const LiveMarkdown = Extension.create({
  name: "liveMarkdown",
  addProseMirrorPlugins: () => {
    let view: EditorView | undefined;
    let isPressed = false;

    return [
      new Plugin<LiveMarkdownState>({
        key,
        state: {
          init: (_, state) => createState(state),
          apply: (transaction, previous, _, state) => {
            const isAskedFor = transaction.getMeta(key) === true;

            if (
              !transaction.docChanged &&
              !transaction.selectionSet &&
              !isAskedFor
            ) {
              return previous;
            }
            if (view?.composing) {
              // The text is read all the same, for each line's direction.
              return {
                ...read(state),
                decorations: previous.decorations.map(
                  transaction.mapping,
                  transaction.doc,
                ),
              };
            }
            return isPressed && !transaction.docChanged
              ? previous
              : createState(state);
          },
        },
        props: {
          decorations: (state) => key.getState(state)?.decorations,
        },
        view: (editorView) => {
          view = editorView;
          let timer: ReturnType<typeof setTimeout> | undefined;
          const listening = new AbortController();
          const { signal } = listening;
          const page = editorView.dom.ownerDocument;

          /** Draws again, once what held the drawing still is over. */
          const redraw = (delay: number) => {
            clearTimeout(timer);
            timer = setTimeout(() => {
              if (!editorView.composing) {
                editorView.dispatch(editorView.state.tr.setMeta(key, true));
              }
            }, delay);
          };
          const release = () => {
            if (isPressed) {
              isPressed = false;
              redraw(0);
            }
          };

          // Ahead of ProseMirror, which may move the cursor as it hears this.
          editorView.dom.addEventListener(
            "mousedown",
            (event) => {
              isPressed = event.button === 0;
            },
            { capture: true, signal },
          );
          // Wherever the button is let go, even if that is never reported.
          for (const type of ["mouseup", "dragend", "keydown"]) {
            page.addEventListener(type, release, { capture: true, signal });
          }
          editorView.dom.addEventListener(
            "compositionend",
            () => redraw(AFTER_COMPOSITION_MS),
            { signal },
          );

          return {
            destroy: () => {
              clearTimeout(timer);
              listening.abort();
            },
          };
        },
      }),
    ];
  },
});
