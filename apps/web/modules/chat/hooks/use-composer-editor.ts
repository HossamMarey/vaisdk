import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";

import type {
  ComposerEditor,
  ComposerEditorOptions,
} from "../services/composer-editor.service";
import { loadComposerEditor } from "../services/load-composer-editor.service";

interface UseComposerEditorOptions extends Omit<
  ComposerEditorOptions,
  "element" | "text" | "selection"
> {
  /** Where the editor goes. */
  hostRef: RefObject<HTMLDivElement | null>;
  /** The plain box that the editor takes over from. */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /** True while an IME word is being composed in the plain box. */
  isComposingRef: RefObject<boolean>;
}

type CreateComposerEditor = (options: ComposerEditorOptions) => ComposerEditor;

export interface UseComposerEditorResult {
  /** Unset until the editor has taken the plain box's place. */
  editor: ComposerEditor | undefined;
}

/** What is selected in the plain box. */
const readSelection = ({
  selectionStart,
  selectionEnd,
  selectionDirection,
}: HTMLTextAreaElement) =>
  selectionDirection === "backward"
    ? { anchor: selectionEnd, head: selectionStart }
    : { anchor: selectionStart, head: selectionEnd };

/**
 * Loads the editor after the first paint, and puts it in the plain box's place,
 * with the same text, cursor and focus. An IME word is finished first. If the
 * editor can't load, the plain box stays.
 */
export const useComposerEditor = ({
  hostRef,
  textareaRef,
  isComposingRef,
  attributes,
  paragraphClass,
  getInheritedDir,
  onTextChange,
  onKeyDown,
  onTyping,
  onCaretChange,
}: UseComposerEditorOptions): UseComposerEditorResult => {
  const [editor, setEditor] = useState<ComposerEditor>();
  const handleTextChange = useEffectEvent(onTextChange);
  const handleKeyDown = useEffectEvent(onKeyDown);
  const handleTyping = useEffectEvent(onTyping);
  const handleCaretChange = useEffectEvent(onCaretChange);
  const getBoxOptions = useEffectEvent(() => ({
    attributes,
    paragraphClass,
    getInheritedDir,
  }));

  useEffect(() => {
    let created: ComposerEditor | undefined;
    const leaving = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;

    const takeOver = (createComposerEditor: CreateComposerEditor) => {
      const textarea = textareaRef.current;
      const element = hostRef.current;

      if (leaving.signal.aborted || !textarea || !element) {
        return;
      }
      if (isComposingRef.current) {
        // Once the word is in, which some browsers do just after this event.
        textarea.addEventListener(
          "compositionend",
          () => {
            timer = setTimeout(() => takeOver(createComposerEditor));
          },
          { once: true, signal: leaving.signal },
        );
        return;
      }
      const hasFocus = document.activeElement === textarea;

      created = createComposerEditor({
        ...getBoxOptions(),
        element,
        text: textarea.value,
        selection: readSelection(textarea),
        onTextChange: (text) => handleTextChange(text),
        onKeyDown: (event) => handleKeyDown(event),
        onTyping: () => handleTyping(),
        onCaretChange: (caret) => handleCaretChange(caret),
      });
      if (hasFocus) {
        created.focus();
      }
      // At once, so that nothing typed lands between the two boxes.
      flushSync(() => setEditor(created));
    };

    loadComposerEditor()
      .then(({ createComposerEditor }) => takeOver(createComposerEditor))
      .catch((error: unknown) => {
        console.warn("The composer's editor didn't load.", error);
      });

    return () => {
      leaving.abort();
      clearTimeout(timer);
      created?.destroy();
      setEditor(undefined);
    };
  }, [hostRef, textareaRef, isComposingRef]);

  return { editor };
};
