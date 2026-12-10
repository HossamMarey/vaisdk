"use client";

import { SendHorizontal } from "lucide-react";
import { type KeyboardEvent, useRef, useState } from "react";

interface ComposerProps {
  label: string;
  placeholder: string;
  sendLabel: string;
  /** While true, the person can type but not send. */
  isAnswering: boolean;
  onSend: (text: string) => void;
}

export const Composer = ({
  label,
  placeholder,
  sendLabel,
  isAnswering,
  onSend,
}: ComposerProps) => {
  const [draft, setDraft] = useState("");
  const isComposingRef = useRef(false);
  const text = draft.trim();
  const canSend = !isAnswering && text !== "";

  const handleSend = () => {
    if (!canSend) {
      return;
    }
    onSend(text);
    setDraft("");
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
      className="flex min-h-composer-height items-end gap-md rounded-xl border border-border bg-surface-elevated p-lg shadow-sm transition-shadow duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none"
      onSubmit={(event) => {
        event.preventDefault();
        handleSend();
      }}
    >
      <textarea
        aria-label={label}
        placeholder={placeholder}
        dir={draft === "" ? undefined : "auto"}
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
        className="min-w-0 flex-1 resize-none bg-transparent text-start font-body-md text-body-md leading-body-md tracking-body-md text-on-surface placeholder:text-on-surface-muted focus:outline-none rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar"
      />
      <button
        type="submit"
        aria-label={sendLabel}
        disabled={!canSend}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary transition-colors duration-150 hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-on-disabled motion-reduce:transition-none"
      >
        <SendHorizontal
          className="size-lg rtl:-scale-x-100"
          aria-hidden="true"
        />
      </button>
    </form>
  );
};
