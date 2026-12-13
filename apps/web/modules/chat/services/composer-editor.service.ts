/**
 * The composer's editor (ADR 0008). Its document is the plain text, one
 * paragraph for each line, and it has no formatting of its own, so what is read
 * back is what was typed.
 *
 * Tiptap is large, so only `loadComposerEditor` imports this.
 */
import { Editor, Extension } from "@tiptap/core";
import Document from "@tiptap/extension-document";
import Paragraph from "@tiptap/extension-paragraph";
import Text from "@tiptap/extension-text";
import { UndoRedo } from "@tiptap/extensions";
import { splitBlock } from "@tiptap/pm/commands";
import { Fragment, type Schema, Slice } from "@tiptap/pm/model";
import { EditorState, Plugin, TextSelection } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import { getDirLang, type TextDir } from "@sahm/shared";

import type { ComposerCaret } from "../types/composer-caret.interface";
import type { ComposerDraft } from "../types/composer-draft.interface";
import { countChangedCharacters } from "../utils/count-changed-characters.util";
import { getLineDirs } from "../utils/get-line-dirs.util";
import { isImeKey } from "../utils/is-ime-key.util";
import { readEditorText } from "../utils/read-editor-text.util";
import { LiveMarkdown, readLineProse } from "./composer-markdown.service";

export interface ComposerEditor extends ComposerDraft {
  /**
   * Draws each line's direction again, for when `getInheritedDir` starts to
   * answer otherwise, which the editor can't see.
   */
  redraw: () => void;
  destroy: () => void;
}

export interface ComposerEditorOptions {
  /** The editor's text box is added inside it. */
  element: HTMLElement;
  /** What it opens with. */
  text: string;
  /**
   * What is selected in it, as places in `text`. The two are the same for a
   * plain cursor, and `anchor` is the later one for a selection made backwards.
   */
  selection: { anchor: number; head: number };
  /** The text box's own attributes, such as its label. */
  attributes: Record<string, string>;
  /** The class of each paragraph. */
  paragraphClass: string;
  /** The direction of the UI locale, which the first and any empty line go. */
  getInheritedDir: () => TextDir;
  onTextChange: (text: string) => void;
  /** Offered each key first. True means it was dealt with. */
  onKeyDown: (event: KeyboardEvent) => boolean;
  /** For each edit the person makes, which `setText` isn't, with its size. */
  onTyping: (characters: number) => void;
  /** Where the caret is, whenever that may have changed. */
  onCaretChange: (caret: ComposerCaret) => void;
}

const toParagraphs = (text: string) =>
  text.split("\n").map((line) => ({
    type: "paragraph",
    content: line ? [{ type: "text", text: line }] : [],
  }));

const toDocument = (text: string) => ({
  type: "doc",
  content: toParagraphs(text),
});

/**
 * `text` ready to be put at the cursor: its first line joins the line there,
 * and its last one joins what follows.
 */
const toSlice = (schema: Schema, text: string) =>
  new Slice(
    Fragment.fromArray(
      toParagraphs(text).map((paragraph) => schema.nodeFromJSON(paragraph)),
    ),
    1,
    1,
  );

/**
 * Gives each line its own direction, from the first words that make it clear,
 * and a `lang` to match. The first line, and an empty one, go the way the UI
 * locale does. A line of code is an LTR island.
 */
const LineDirection = Extension.create<{ getInheritedDir: () => TextDir }>({
  name: "lineDirection",
  addProseMirrorPlugins() {
    const { getInheritedDir } = this.options;

    return [
      new Plugin({
        props: {
          decorations: (state) => {
            const decorations: Decoration[] = [];
            const inherited = getInheritedDir();
            const dirs = getLineDirs(readLineProse(state), { inherited });

            state.doc.forEach((line, offset, index) => {
              const dir = dirs[index] ?? inherited;

              decorations.push(
                Decoration.node(offset, offset + line.nodeSize, {
                  dir,
                  lang: getDirLang(dir),
                }),
              );
            });
            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});

const readCaret = (view: EditorView): ComposerCaret => {
  const { dom } = view;
  const { doc, selection } = view.state;
  // Everything being selected puts the head past the last line, so it's taken
  // back to that line's end.
  const head = Math.min(selection.head, doc.content.size - 1);
  const line = dom.children[doc.resolve(head).index(0)];
  const direction = line?.getAttribute("dir") === "rtl" ? "rtl" : "ltr";
  const { left, width } = dom.getBoundingClientRect();

  // Nothing is laid out, so there's nowhere to measure from.
  if (width === 0) {
    return { direction };
  }
  const x = (view.coordsAtPos(head).left - left) / width;

  return { direction, x: Math.min(1, Math.max(0, x)) };
};

/**
 * Reports the caret after anything that may have moved it: an edit, a new
 * selection, a new draft or `redraw`. The view has drawn each line's direction
 * by then.
 */
const CaretReport = Extension.create<{
  onCaretChange: (caret: ComposerCaret) => void;
}>({
  name: "caretReport",
  addProseMirrorPlugins() {
    const { onCaretChange } = this.options;

    const report = (view: EditorView) => onCaretChange(readCaret(view));

    return [
      new Plugin({
        // A new draft makes this view afresh, with no update to follow.
        view: (view) => {
          report(view);

          return { update: report };
        },
      }),
    ];
  },
});

/** The place in the document of a place in its text. */
const toPosition = (text: string, offset: number) =>
  // Each paragraph opens and closes, which takes one more than a line break.
  offset + text.slice(0, offset).split("\n").length;

export const createComposerEditor = ({
  element,
  text,
  selection,
  attributes,
  paragraphClass,
  getInheritedDir,
  onTextChange,
  onKeyDown,
  onTyping,
  onCaretChange,
}: ComposerEditorOptions): ComposerEditor => {
  const editor = new Editor({
    element,
    content: toDocument(text),
    extensions: [
      Document,
      Paragraph.configure({ HTMLAttributes: { class: paragraphClass } }),
      Text,
      UndoRedo,
      LineDirection.configure({ getInheritedDir }),
      LiveMarkdown,
      CaretReport.configure({ onCaretChange }),
    ],
    // Its own style sheet turns ligatures off, which breaks Arabic.
    injectCSS: false,
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: {
      attributes,
      // Only the text is pasted: no other app's HTML, and its line endings as `\n`.
      handlePaste: (view, event) => {
        const pasted = event.clipboardData?.getData("text/plain") ?? "";

        if (pasted) {
          const slice = toSlice(
            view.state.schema,
            pasted.replace(/\r\n?/g, "\n"),
          );
          view.dispatch(
            view.state.tr
              .replaceSelection(slice)
              .scrollIntoView()
              .setMeta("uiEvent", "paste"),
          );
        }
        return true;
      },
      // One line break between lines, where the default puts a blank line.
      clipboardTextSerializer: (slice) =>
        slice.content.textBetween(0, slice.content.size, "\n"),
      handleDOMEvents: {
        // Ahead of ProseMirror's own handling, which on iOS loses Shift.
        keydown: (view, event) => {
          // An input method's Enter: ProseMirror mustn't add a line either.
          if (event.key === "Enter" && isImeKey(event)) {
            return true;
          }
          if (onKeyDown(event)) {
            return true;
          }
          if (event.key !== "Enter" || !event.shiftKey) {
            return false;
          }
          event.preventDefault();
          return splitBlock(view.state, view.dispatch);
        },
      },
    },
    onUpdate: () => {
      const next = getText();
      const changed = countChangedCharacters(lastText, next);

      lastText = next;
      onTextChange(next);
      onTyping(changed);
    },
  });

  const getText = () => readEditorText(editor.state.doc);
  /** The draft as last seen, which `onUpdate` measures each edit against. */
  let lastText = text;

  editor.view.dispatch(
    editor.state.tr.setSelection(
      TextSelection.create(
        editor.state.doc,
        toPosition(text, selection.anchor),
        toPosition(text, selection.head),
      ),
    ),
  );

  return {
    getText,
    setText: (next) => {
      // A new state, so that Undo doesn't reach back into the replaced draft.
      const doc = editor.schema.nodeFromJSON(toDocument(next));

      editor.view.updateState(
        EditorState.create({
          doc,
          selection: TextSelection.atEnd(doc),
          plugins: editor.state.plugins,
        }),
      );
      lastText = next;
      onTextChange(next);
    },
    // Not Tiptap's `focus` command, which waits for the next frame.
    focus: () => editor.view.focus(),
    // New props, so the view reads every decoration again.
    redraw: () => editor.view.setProps({}),
    destroy: () => editor.destroy(),
  };
};
