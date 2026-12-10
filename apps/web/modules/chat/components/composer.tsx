"use client";

import { Pencil } from "lucide-react";
import {
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useState,
} from "react";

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
  /** Set while the composer holds something being edited. */
  edit?: ComposerEdit | undefined;
  /** Optional controls shown on the inline-start side of the composer toolbar. */
  controls?: ReactNode;
  /** The person's earlier Messages, oldest first, for Up and Down. */
  getPrompts: () => string[];
  onSend: (text: string) => void;
  onStop: () => void;
}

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
    },
    [noteText],
  );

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

  const handleFormClick = (event: MouseEvent<HTMLFormElement>) => {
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
      data-composer=""
      // An edit stays open even when emptied, so its title and Cancel show.
      data-empty={draft === "" && !edit ? "" : undefined}
      onClick={handleFormClick}
      className="rounded-xl border border-border bg-surface-elevated shadow-sm transition-shadow duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
    >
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
      />
      <div
        data-composer-toolbar=""
        className="flex items-center justify-between gap-sm"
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
      </div>
    </form>
  );
};
