"use client";

import { Pencil } from "lucide-react";
import {
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  InputGroup,
  InputGroupAddon,
} from "@/common/components/ui/input-group";
import { cn } from "@/common/utils/cn.util";
import type { MascotSignals } from "@/modules/mascot";

import { FIELD_FRAME_FOCUS_CLASS } from "../constants/field-frame.const";
import { usePromptHistory } from "../hooks/use-prompt-history";
import type { ComposerDraft } from "../types/composer-draft.interface";
import type { ComposerEdit } from "../types/composer-edit.interface";
import { ComposerButtons } from "./composer-buttons";
import { DraftField } from "./draft-field";

interface ComposerProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  queueLabel: string;
  stopLabel: string;
  /** While true, what is sent waits for the Answer to end. */
  isAnswering: boolean;
  /** Reads, sets and focuses the draft from outside. */
  draftRef: RefObject<ComposerDraft | null>;
  /** Told of focus, typing and the caret, never of the text. */
  mascot: MascotSignals;
  /** Drawn over the frame, which it's placed against. */
  topEdge?: ReactNode;
  /** Set while the composer holds something being edited. */
  edit?: ComposerEdit | undefined;
  /** Optional controls shown on the inline-start side of the composer toolbar. */
  controls?: ReactNode;
  /** The person's earlier Messages, oldest first, for Up and Down. */
  getPrompts: () => string[];
  onSend: (text: string) => void;
  onStop: () => void;
}

const FRAME_CLASS = cn(
  "h-auto flex-col items-stretch rounded-xl border-border bg-surface-elevated shadow-sm transition-shadow duration-micro motion-reduce:transition-none dark:bg-surface-elevated",
  // The Send button is off while the draft is empty, which mustn't fade it all.
  "has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated has-disabled:[&:not(:has([popover]_:disabled))]:opacity-100 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated",
  FIELD_FRAME_FOCUS_CLASS,
);

const isCoarsePointer = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

export const Composer = ({
  label,
  placeholder,
  sendLabel,
  queueLabel,
  stopLabel,
  isAnswering,
  draftRef,
  mascot,
  topEdge,
  edit,
  controls,
  getPrompts,
  onSend,
  onStop,
}: ComposerProps) => {
  const [draft, setDraft] = useState("");
  const hasText = draft.trim() !== "";
  const history = usePromptHistory({ draftRef, getPrompts });
  const { noteText } = history;
  const handleTextChange = useCallback(
    (text: string) => {
      noteText(text);
      setDraft(text);
      mascot.setEmpty(text.trim() === "");
    },
    [noteText, mascot],
  );

  const formRef = useRef<HTMLFormElement>(null);
  // Focus given before React started fired no `onFocus`.
  useLayoutEffect(() => {
    if (formRef.current?.contains(document.activeElement)) {
      mascot.setFocused(true);
    }
  }, [mascot]);

  /** Sends the draft as it is. One that is only spaces stays. */
  const handleSend = () => {
    const text = draftRef.current?.getText() ?? "";

    if (text.trim() === "") {
      return;
    }
    // Cleared first: sending an edit puts the person's draft back.
    draftRef.current?.setText("");
    onSend(text);
  };

  const handleStop = () => {
    onStop();
    draftRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent): boolean => {
    if (event.key !== "Enter") {
      // While editing, the composer holds that Message and no other.
      return edit ? false : history.handleKeyDown(event);
    }
    // On a touch screen Enter adds a line, and only the button sends.
    if (event.shiftKey || isCoarsePointer()) {
      return false;
    }
    event.preventDefault();
    handleSend();
    return true;
  };

  const handleFrameClick = (event: MouseEvent<HTMLDivElement>) => {
    if (
      event.target instanceof Element &&
      event.target.closest("button, [data-composer-draft]")
    ) {
      return;
    }
    draftRef.current?.focus();
  };

  return (
    <form
      ref={formRef}
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
      onFocus={() => mascot.setFocused(true)}
      onBlur={(event) => {
        // Moving within the composer isn't leaving it.
        if (!event.currentTarget.contains(event.relatedTarget)) {
          mascot.setFocused(false);
        }
      }}
    >
      <InputGroup
        data-composer=""
        // An edit stays open even when emptied, so its title and Cancel show.
        data-empty={draft === "" && !edit ? "" : undefined}
        onClick={handleFrameClick}
        className={FRAME_CLASS}
      >
        {/* The same element each time, so typing doesn't render it again. */}
        {topEdge}
        {/* Always there, so that its words are read out as they arrive. */}
        <p
          aria-live="polite"
          className={
            edit
              ? "flex items-center gap-sm font-label text-label leading-label font-medium text-primary rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
              : "sr-only"
          }
        >
          {edit ? (
            <>
              <Pencil className="size-4 shrink-0" aria-hidden="true" />
              {edit.title}
            </>
          ) : null}
        </p>
        <DraftField
          ref={draftRef}
          label={label}
          placeholder={placeholder}
          text={draft}
          onTextChange={handleTextChange}
          onKeyDown={handleKeyDown}
          onTyping={mascot.noteTyping}
          onCaretChange={mascot.setCaret}
        />
        <InputGroupAddon
          align="block-end"
          data-composer-toolbar=""
          className="cursor-auto justify-between gap-sm p-0 font-normal text-on-surface select-auto"
        >
          <div data-composer-controls="" className="min-w-0 flex-1">
            {controls}
          </div>
          <ComposerButtons
            sendLabel={sendLabel}
            queueLabel={queueLabel}
            stopLabel={stopLabel}
            isAnswering={isAnswering}
            hasText={hasText}
            draftRef={draftRef}
            edit={edit}
            onStop={handleStop}
          />
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
};
