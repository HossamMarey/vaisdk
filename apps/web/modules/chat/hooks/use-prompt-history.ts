import { type RefObject, useCallback, useRef } from "react";

import type { ComposerDraft } from "../types/composer-draft.interface";

interface UsePromptHistoryOptions {
  draftRef: RefObject<ComposerDraft | null>;
  /** The person's earlier Messages, oldest first. */
  getPrompts: () => string[];
}

/** Which way each key goes through the Messages. */
const STEPS: Partial<Record<string, number>> = { ArrowUp: -1, ArrowDown: 1 };

export interface UsePromptHistoryResult {
  /** Offered each key. True means it moved through the Messages. */
  handleKeyDown: (event: KeyboardEvent) => boolean;
  /** Told of every change to the composer's text. The same every render. */
  noteText: (text: string) => void;
}

/**
 * Up in an empty composer brings back the person's earlier Messages, and Down
 * goes forward through them and back to empty. Changing the text ends that, and
 * the two keys move the cursor again.
 */
export const usePromptHistory = ({
  draftRef,
  getPrompts,
}: UsePromptHistoryOptions): UsePromptHistoryResult => {
  /** The one in the composer, until its text is changed. */
  const recalledRef = useRef<{ index: number; text: string }>(undefined);
  const noteText = useCallback((text: string) => {
    if (recalledRef.current?.text !== text) {
      recalledRef.current = undefined;
    }
  }, []);

  const handleKeyDown = (event: KeyboardEvent): boolean => {
    const step = STEPS[event.key];
    // With one of these, an arrow selects or jumps.
    const isModified =
      event.shiftKey || event.ctrlKey || event.altKey || event.metaKey;

    if (step === undefined || isModified) {
      return false;
    }
    const recalled = recalledRef.current;

    // Only Up starts, and only in an empty composer.
    if (!recalled && (step > 0 || draftRef.current?.getText() !== "")) {
      return false;
    }
    const prompts = getPrompts();

    if (prompts.length === 0) {
      return false;
    }
    event.preventDefault();
    const index = Math.max((recalled?.index ?? prompts.length) + step, 0);
    const text = prompts[index];

    // Set first, so the change that follows doesn't count as the person's.
    // Past the newest one, the composer is empty again.
    recalledRef.current = text === undefined ? undefined : { index, text };
    draftRef.current?.setText(text ?? "");
    return true;
  };

  return { handleKeyDown, noteText };
};
