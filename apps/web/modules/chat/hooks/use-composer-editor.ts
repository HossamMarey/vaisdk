import { type RefObject, useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";

import type {
  ComposerEditor,
  ComposerEditorOptions,
} from "../services/composer-editor.service";
import { loadComposerEditor } from "../services/load-composer-editor.service";

interface UseComposerEditorOptions extends Omit<
  ComposerEditorOptions,
  "element" | "text"
> {
  /** Where the editor goes. */
  hostRef: RefObject<HTMLDivElement | null>;
  /** The plain box that the editor takes over from. */
  textareaRef: RefObject<HTMLTextAreaElement | null>;
}

export interface UseComposerEditorResult {
  /** Unset until the editor has taken the plain box's place. */
  editor: ComposerEditor | undefined;
}

/**
 * Loads the editor after the first paint, and puts it in the plain box's place
 * with the same text. If it can't load, the plain box stays.
 */
export const useComposerEditor = ({
  hostRef,
  textareaRef,
  attributes,
  paragraphClass,
  onTextChange,
  onKeyDown,
}: UseComposerEditorOptions): UseComposerEditorResult => {
  const [editor, setEditor] = useState<ComposerEditor>();
  const handleTextChange = useEffectEvent(onTextChange);
  const handleKeyDown = useEffectEvent(onKeyDown);
  const getBoxOptions = useEffectEvent(() => ({ attributes, paragraphClass }));

  useEffect(() => {
    let created: ComposerEditor | undefined;
    let isLeft = false;

    const takeOver = async () => {
      const { createComposerEditor } = await loadComposerEditor();
      const textarea = textareaRef.current;
      const element = hostRef.current;

      if (isLeft || !textarea || !element) {
        return;
      }
      created = createComposerEditor({
        ...getBoxOptions(),
        element,
        text: textarea.value,
        onTextChange: (text) => handleTextChange(text),
        onKeyDown: (event) => handleKeyDown(event),
      });
      // At once, so that nothing typed lands between the two boxes.
      flushSync(() => setEditor(created));
    };

    takeOver().catch((error: unknown) => {
      console.warn("The composer's editor didn't load.", error);
    });

    return () => {
      isLeft = true;
      created?.destroy();
      setEditor(undefined);
    };
  }, [hostRef, textareaRef]);

  return { editor };
};
