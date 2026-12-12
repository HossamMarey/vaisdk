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
import { Decoration, DecorationSet } from "@tiptap/pm/view";

import { getDirLang, type TextDir } from "@sahm/shared";

import type { ComposerDraft } from "../types/composer-draft.interface";
import { getLineDirs } from "../utils/get-line-dirs.util";
import { isImeKey } from "../utils/is-ime-key.util";
import { readEditorText } from "../utils/read-editor-text.util";
import { LiveMarkdown, readLineProse } from "./composer-markdown.service";

export interface ComposerEditor extends ComposerDraft {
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
 * Gives each line its own direction, from the words most of its first ones
 * are in, and a `lang` to match. The first line, and an empty one, go the way
 * the UI locale does. A line of code is an LTR island.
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
            const prose = readLineProse(state);
            const inherited = getInheritedDir();
            // A line being typed isn't settled until the cursor has left it.
            const typedIndex = state.selection.$head.index(0);
            const dirs = getLineDirs(
              prose.map((text) => text ?? ""),
              {
                inherited,
                isFinal: (index) => index !== typedIndex,
              },
            );

            state.doc.forEach((line, offset, index) => {
              const isCode = prose[index] === undefined;
              const dir = isCode ? "ltr" : (dirs[index] ?? inherited);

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
    onUpdate: () => onTextChange(getText()),
  });

  const getText = () => readEditorText(editor.state.doc);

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
      onTextChange(next);
    },
    // Not Tiptap's `focus` command, which waits for the next frame.
    focus: () => editor.view.focus(),
    destroy: () => editor.destroy(),
  };
};
