"use client";

import {
  type MouseEvent,
  type ReactNode,
  type RefObject,
  useState,
} from "react";

import type { ComposerDraft } from "../types/composer-draft.interface";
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
  /** Optional controls shown on the inline-start side of the composer toolbar. */
  controls?: ReactNode;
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
  controls,
  onSend,
  onStop,
}: ComposerProps) => {
  const [draft, setDraft] = useState("");
  const hasText = draft.trim() !== "";

  /** Sends the draft as it is. One that is only spaces stays. */
  const handleSend = () => {
    const text = draftRef.current?.getText() ?? "";

    if (text.trim() === "") {
      return;
    }
    onSend(text);
    draftRef.current?.setText("");
  };

  const handleStop = () => {
    onStop();
    draftRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent): boolean => {
    if (event.key !== "Enter" || event.shiftKey || isCoarsePointer()) {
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
      data-empty={draft === "" ? "" : undefined}
      onClick={handleFormClick}
      className="rounded-xl border border-border bg-surface-elevated shadow-sm transition-shadow duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
    >
      <DraftField
        ref={draftRef}
        label={label}
        placeholder={placeholder}
        text={draft}
        onTextChange={setDraft}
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
          onStop={handleStop}
        />
      </div>
    </form>
  );
};
