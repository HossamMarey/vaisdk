"use client";

import { Check, ListPlus, SendHorizontal, Square } from "lucide-react";
import { AnimatePresence, motion, useIsPresent } from "motion/react";
import {
  type MouseEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
} from "react";

import { motionTokens } from "@sahm/brand/motion";
import { tokens } from "@sahm/brand/tokens";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import {
  COMPOSER_TOOLTIP_DELAY_MS,
  STOP_CLICK_GUARD_MS,
} from "../constants/chat.const";
import type { ComposerDraft } from "../types/composer-draft.interface";
import type { ComposerEdit } from "../types/composer-edit.interface";

interface SideStopButtonProps {
  label: string;
  draftRef: RefObject<ComposerDraft | null>;
  dirSign: 1 | -1;
  onStop: () => void;
}

/**
 * Outlined Stop button that slides out from inline-end beside Queue/Save.
 * While exiting, it hides from assistive tech and hands focus back to the
 * draft so there is never a duplicate accessible Stop button.
 */
const SideStopButton = ({
  label,
  draftRef,
  dirSign,
  onStop,
}: SideStopButtonProps) => {
  const isPresent = useIsPresent();
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isPresent && document.activeElement === buttonRef.current) {
      draftRef.current?.focus();
    }
  }, [isPresent, draftRef]);

  const setRef = useCallback(
    (button: HTMLButtonElement) => {
      buttonRef.current = button;

      return () => {
        if (document.activeElement === button) {
          draftRef.current?.focus();
        }
        buttonRef.current = null;
      };
    },
    [draftRef],
  );

  return (
    <motion.div
      data-composer-side-stop=""
      aria-hidden={!isPresent || undefined}
      initial={{ opacity: 0, x: dirSign * tokens.spacing.xl, scale: 0.85 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{
        opacity: 0,
        x: dirSign * tokens.spacing.lg,
        scale: 0.88,
        transition: {
          duration: motionTokens.durations.micro,
          ease: motionTokens.easings.exit,
        },
      }}
      transition={motionTokens.springs.snappy}
      className={isPresent ? undefined : "pointer-events-none"}
    >
      <IconTooltip label={label} delayDuration={COMPOSER_TOOLTIP_DELAY_MS}>
        <Button
          ref={setRef}
          variant="outline"
          size="icon-lg"
          type="button"
          tabIndex={isPresent ? undefined : -1}
          aria-label={label}
          onClick={onStop}
          className="rounded-full bg-surface-elevated text-on-surface hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted"
        >
          <Square className="size-md fill-current" aria-hidden="true" />
        </Button>
      </IconTooltip>
    </motion.div>
  );
};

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
  const locale = useLocale();
  const isReducedMotion = useReducedMotion();
  const dirSign = LOCALE_DIRECTIONS[locale] === "rtl" ? -1 : 1;

  const isStop = isAnswering && !hasText && !edit;
  const isQueue = isAnswering && hasText && !edit;
  const isSave = edit?.saveLabel !== undefined;
  const shouldShowSideStop = isAnswering && !isStop;
  const mode = isStop ? "stop" : isQueue ? "queue" : isSave ? "save" : "send";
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

  const icon = isStop ? (
    <Square className="size-md fill-current" aria-hidden="true" />
  ) : isQueue ? (
    <ListPlus className="size-lg rtl:-scale-x-100" aria-hidden="true" />
  ) : isSave ? (
    <Check className="size-lg" aria-hidden="true" />
  ) : (
    <SendHorizontal className="size-lg rtl:-scale-x-100" aria-hidden="true" />
  );

  return (
    <div
      data-composer-buttons=""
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
      {isReducedMotion ? (
        shouldShowSideStop ? (
          <div data-composer-side-stop="">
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
          </div>
        ) : null
      ) : (
        <AnimatePresence initial={false}>
          {shouldShowSideStop ? (
            <SideStopButton
              key="side-stop"
              label={stopLabel}
              draftRef={draftRef}
              dirSign={dirSign}
              onStop={handleStop}
            />
          ) : null}
        </AnimatePresence>
      )}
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
          className="relative overflow-hidden rounded-full hover:bg-primary-hover active:bg-primary-pressed disabled:pointer-events-auto disabled:cursor-not-allowed motion-reduce:transition-none"
        >
          {isReducedMotion ? (
            <span
              data-composer-action-icon={mode}
              className="inline-flex items-center justify-center"
            >
              {icon}
            </span>
          ) : (
            <AnimatePresence initial={false}>
              <motion.span
                key={mode}
                data-composer-action-icon={mode}
                initial={{ opacity: 0, scale: 0.65 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{
                  opacity: 0,
                  scale: 0.65,
                  transition: {
                    duration: motionTokens.durations.micro,
                    ease: motionTokens.easings.exit,
                  },
                }}
                transition={motionTokens.springs.snappy}
                className="absolute inset-0 inline-flex items-center justify-center"
              >
                {icon}
              </motion.span>
            </AnimatePresence>
          )}
        </Button>
      </IconTooltip>
    </div>
  );
};
