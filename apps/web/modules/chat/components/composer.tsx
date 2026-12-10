"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  type Ref,
  type RefObject,
  useImperativeHandle,
  useRef,
  useState,
} from "react";

import { getTextLang } from "../utils/get-text-lang.util";
import { ComposerButtons } from "./composer-buttons";

export type ComposerHandle = {
  /** Puts `text` in the composer, unless something is typed there already. */
  offerDraft: (text: string) => void;
};

interface ComposerProps {
  ref?: Ref<ComposerHandle>;
  label: string;
  placeholder: string;
  sendLabel: string;
  queueLabel: string;
  stopLabel: string;
  /** While true, what is sent waits for the Answer to end. */
  isAnswering: boolean;
  /** The text box, so that a control that disappears can hand focus to it. */
  inputRef: RefObject<HTMLTextAreaElement | null>;
  /** Optional controls shown on the inline-start side of the composer toolbar. */
  controls?: ReactNode;
  onSend: (text: string) => void;
  onStop: () => void;
}

export const Composer = ({
  ref,
  label,
  placeholder,
  sendLabel,
  queueLabel,
  stopLabel,
  isAnswering,
  inputRef,
  controls,
  onSend,
  onStop,
}: ComposerProps) => {
  const [draft, setDraft] = useState("");
  const isComposingRef = useRef(false);
  const text = draft.trim();
  const canSend = text !== "";

  useImperativeHandle(
    ref,
    () => ({
      offerDraft: (offered) => {
        setDraft((current) => (current.trim() === "" ? offered : current));
        inputRef.current?.focus();
      },
    }),
    [inputRef],
  );

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    onSend(text);
    setDraft("");
  };

  const handleStop = () => {
    onStop();
    inputRef.current?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey) {
      return;
    }
    if (event.nativeEvent.isComposing || isComposingRef.current) {
      return;
    }
    event.preventDefault();
    handleSend();
  };

  return (
    <form
      className="flex min-h-composer-height flex-col gap-sm rounded-xl border border-border bg-surface-elevated p-lg shadow-sm transition-shadow duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
    >
      <textarea
        ref={inputRef}
        aria-label={label}
        placeholder={placeholder}
        dir={draft === "" ? undefined : "auto"}
        lang={getTextLang(draft)}
        rows={2}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        onCompositionStart={() => {
          isComposingRef.current = true;
        }}
        onCompositionEnd={() => {
          isComposingRef.current = false;
        }}
        className="w-full min-w-0 resize-none bg-transparent text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar"
      />
      <div className="flex items-center justify-between gap-sm">
        <div className="min-w-0 flex-1">{controls}</div>
        <ComposerButtons
          sendLabel={sendLabel}
          queueLabel={queueLabel}
          stopLabel={stopLabel}
          isAnswering={isAnswering}
          hasText={canSend}
          inputRef={inputRef}
          onStop={handleStop}
        />
      </div>
    </form>
  );
};
