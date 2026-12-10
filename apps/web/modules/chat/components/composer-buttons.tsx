import { ListPlus, SendHorizontal, Square } from "lucide-react";
import { type MouseEvent, type RefObject, useCallback, useRef } from "react";

import { cn } from "@/common/utils/cn.util";

import { STOP_CLICK_GUARD_MS } from "../constants/chat.const";
import type { ComposerDraft } from "../types/composer-draft.interface";

interface ComposerButtonsProps {
  sendLabel: string;
  queueLabel: string;
  stopLabel: string;
  /** While true, sending queues, and the Answer can be stopped. */
  isAnswering: boolean;
  /** Whether the composer holds something to send. */
  hasText: boolean;
  /** The draft, which takes focus from a button that disappears. */
  draftRef: RefObject<ComposerDraft | null>;
  onStop: () => void;
}

const BUTTON_CLASS =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated pointer-coarse:size-touch-target motion-reduce:transition-none";

/**
 * Send, or Stop while an Answer streams. With text typed then, it's Queue, with
 * Stop beside it. The main button stays the same element throughout, so
 * keyboard focus survives each switch.
 *
 * Just after Stop they ignore clicks, so that a double-click on it can't land
 * on what took its place and send.
 */
export const ComposerButtons = ({
  sendLabel,
  queueLabel,
  stopLabel,
  isAnswering,
  hasText,
  draftRef,
  onStop,
}: ComposerButtonsProps) => {
  const isStop = isAnswering && !hasText;
  const label = isStop ? stopLabel : isAnswering ? queueLabel : sendLabel;
  const sideStopRef = useCallback(
    (button: HTMLButtonElement) => () => {
      if (document.activeElement === button) {
        draftRef.current?.focus();
      }
    },
    [draftRef],
  );
  const stoppedAtRef = useRef(0);
  const handleStop = () => {
    stoppedAtRef.current = Date.now();
    onStop();
  };
  const handleClickCapture = (event: MouseEvent) => {
    if (Date.now() - stoppedAtRef.current < STOP_CLICK_GUARD_MS) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  return (
    <div
      className="flex shrink-0 items-center gap-sm"
      onClickCapture={handleClickCapture}
    >
      {isAnswering && hasText ? (
        <button
          key="side-stop"
          ref={sideStopRef}
          type="button"
          aria-label={stopLabel}
          title={stopLabel}
          onClick={handleStop}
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
        onClick={isStop ? handleStop : undefined}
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
