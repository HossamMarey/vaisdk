import { ListPlus, SendHorizontal, Square } from "lucide-react";
import { type RefObject, useCallback } from "react";

import { cn } from "@/common/utils/cn.util";

interface ComposerButtonsProps {
  sendLabel: string;
  queueLabel: string;
  stopLabel: string;
  /** While true, sending queues, and the Answer can be stopped. */
  isAnswering: boolean;
  /** Whether the composer holds something to send. */
  hasText: boolean;
  /** The text box, which takes focus from a button that disappears. */
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onStop: () => void;
}

const BUTTON_CLASS =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated motion-reduce:transition-none";

/**
 * Send, or Stop while an Answer streams. With text typed then, it's Queue, with
 * Stop beside it. The main button stays the same element throughout, so
 * keyboard focus survives each switch.
 */
export const ComposerButtons = ({
  sendLabel,
  queueLabel,
  stopLabel,
  isAnswering,
  hasText,
  inputRef,
  onStop,
}: ComposerButtonsProps) => {
  const isStop = isAnswering && !hasText;
  const label = isStop ? stopLabel : isAnswering ? queueLabel : sendLabel;
  const sideStopRef = useCallback(
    (button: HTMLButtonElement) => () => {
      if (document.activeElement === button) {
        inputRef.current?.focus();
      }
    },
    [inputRef],
  );

  return (
    <div className="flex shrink-0 items-center gap-sm">
      {isAnswering && hasText ? (
        <button
          key="side-stop"
          ref={sideStopRef}
          type="button"
          aria-label={stopLabel}
          title={stopLabel}
          onClick={onStop}
          className={cn(
            BUTTON_CLASS,
            "border border-border bg-surface-elevated text-on-surface hover:bg-surface-muted",
          )}
        >
          <Square className="size-md fill-current" aria-hidden="true" />
        </button>
      ) : null}
      <button
        key="main"
        type={isStop ? "button" : "submit"}
        aria-label={label}
        title={label}
        disabled={!isAnswering && !hasText}
        onClick={isStop ? onStop : undefined}
        className={cn(
          BUTTON_CLASS,
          "bg-primary text-on-primary hover:bg-primary-hover active:bg-primary-pressed disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-on-disabled",
        )}
      >
        {isStop ? (
          <Square className="size-md fill-current" aria-hidden="true" />
        ) : isAnswering ? (
          <ListPlus className="size-lg rtl:-scale-x-100" aria-hidden="true" />
        ) : (
          <SendHorizontal
            className="size-lg rtl:-scale-x-100"
            aria-hidden="true"
          />
        )}
      </button>
    </div>
  );
};
