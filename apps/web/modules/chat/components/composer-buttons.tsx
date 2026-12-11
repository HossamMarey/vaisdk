import { Check, ListPlus, SendHorizontal, Square } from "lucide-react";
import { type MouseEvent, type RefObject, useCallback, useRef } from "react";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";

import {
  COMPOSER_TOOLTIP_DELAY_MS,
  STOP_CLICK_GUARD_MS,
} from "../constants/chat.const";
import type { ComposerDraft } from "../types/composer-draft.interface";
import type { ComposerEdit } from "../types/composer-edit.interface";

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
  /** Set while editing: the main button then saves or sends the edit. */
  edit?: ComposerEdit | undefined;
  onStop: () => void;
}

/**
 * Send, or Stop while an Answer streams. With text typed then, it's Queue, with
 * Stop beside it. While editing, it's Save or Send, with Cancel, and Stop too
 * while an Answer streams. The main button stays the same element throughout,
 * so keyboard focus survives each switch.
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
  edit,
  onStop,
}: ComposerButtonsProps) => {
  const isStop = isAnswering && !hasText && !edit;
  const isQueue = isAnswering && hasText && !edit;
  const isSave = edit?.saveLabel !== undefined;
  const label = isStop
    ? stopLabel
    : isQueue
      ? queueLabel
      : (edit?.saveLabel ?? sendLabel);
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
      {edit ? (
        <Button
          key="cancel"
          variant="ghost"
          size="lg"
          type="button"
          onClick={edit.onCancel}
          className="rounded-full px-md font-label text-label leading-label text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          {edit.cancelLabel}
        </Button>
      ) : null}
      {isAnswering && !isStop ? (
        <IconTooltip
          key="side-stop"
          label={stopLabel}
          delayDuration={COMPOSER_TOOLTIP_DELAY_MS}
        >
          <Button
            ref={sideStopRef}
            variant="outline"
            size="icon-lg"
            type="button"
            aria-label={stopLabel}
            onClick={handleStop}
            className="rounded-full bg-surface-elevated text-on-surface hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted"
          >
            <Square className="size-md fill-current" aria-hidden="true" />
          </Button>
        </IconTooltip>
      ) : null}
      <IconTooltip
        key="main"
        label={label}
        delayDuration={COMPOSER_TOOLTIP_DELAY_MS}
      >
        <Button
          size="icon-lg"
          type={isStop ? "button" : "submit"}
          aria-label={label}
          disabled={!hasText && !isStop}
          onClick={isStop ? handleStop : undefined}
          // A click on it while it's off stays on it.
          className="rounded-full hover:bg-primary-hover active:bg-primary-pressed disabled:pointer-events-auto disabled:cursor-not-allowed motion-reduce:transition-none"
        >
          {isStop ? (
            <Square className="size-md fill-current" aria-hidden="true" />
          ) : isQueue ? (
            <ListPlus className="size-lg rtl:-scale-x-100" aria-hidden="true" />
          ) : isSave ? (
            <Check className="size-lg" aria-hidden="true" />
          ) : (
            <SendHorizontal
              className="size-lg rtl:-scale-x-100"
              aria-hidden="true"
            />
          )}
        </Button>
      </IconTooltip>
    </div>
  );
};
