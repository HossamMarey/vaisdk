"use client";

import { ListPlus, SendHorizontal, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { Button } from "@/common/components/ui/button";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { MomentOptionCard } from "./moment-option-card";
import {
  PROTOTYPE_COPY,
  type OptionKey,
  type OptionMeta,
} from "./prototype-copy.const";

type ButtonMode = "send" | "stop" | "queue";

interface ComposerButtonStageProps {
  meta: OptionMeta;
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

const ComposerButtonStage = ({
  meta,
  locale,
  isReducedMotion,
  globalReplayToken,
}: ComposerButtonStageProps) => {
  const copy = PROTOTYPE_COPY[locale];
  const buttonCopy = copy.moments.buttons;
  const isRtl = LOCALE_DIRECTIONS[locale] === "rtl";
  const dirSign = isRtl ? -1 : 1;

  const [mode, setMode] = useState<ButtonMode>("send");
  const [pulseCount, setPulseCount] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const timerId of timersRef.current) {
      window.clearTimeout(timerId);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const selectMode = useCallback(
    (nextMode: ButtonMode) => {
      clearTimers();
      setMode(nextMode);
      setPulseCount((count) => count + 1);
    },
    [clearTimers],
  );

  const handleReplaySequence = useCallback(() => {
    clearTimers();
    setMode("send");
    setPulseCount((count) => count + 1);

    const stepMs = motionTokens.durations.hero * 1000;
    const toStop = window.setTimeout(() => {
      setMode("stop");
      setPulseCount((count) => count + 1);
    }, stepMs);
    const toQueue = window.setTimeout(() => {
      setMode("queue");
      setPulseCount((count) => count + 1);
    }, stepMs * 2);

    timersRef.current = [toStop, toQueue];
  }, [clearTimers]);

  useEffect(() => {
    if (globalReplayToken > 0) {
      handleReplaySequence();
    }
  }, [globalReplayToken, handleReplaySequence]);

  const isStop = mode === "stop";
  const isQueue = mode === "queue";
  const modeLabel = isStop
    ? buttonCopy.stop
    : isQueue
      ? `${buttonCopy.queue} + ${buttonCopy.stop}`
      : buttonCopy.send;

  const iconInitial = isReducedMotion
    ? false
    : meta.key === "A"
      ? { opacity: 0, scale: 0.65 }
      : meta.key === "B"
        ? { opacity: 0, x: -dirSign * 6, rotate: -dirSign * 14 }
        : { opacity: 0 };

  const iconExit = isReducedMotion
    ? { opacity: 0, transition: { duration: 0 } }
    : meta.key === "A"
      ? { opacity: 0, scale: 0.65 }
      : meta.key === "B"
        ? { opacity: 0, x: dirSign * 6, rotate: dirSign * 14 }
        : { opacity: 0 };

  const iconTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? motionTokens.springs.snappy
      : meta.key === "B"
        ? {
            duration: motionTokens.durations.micro,
            ease: motionTokens.easings.enter,
          }
        : {
            duration: motionTokens.durations.micro,
            ease: motionTokens.easings.standard,
          };

  const sideStopInitial = isReducedMotion
    ? false
    : meta.key === "A"
      ? { opacity: 0, x: dirSign * 24, scale: 0.85 }
      : meta.key === "B"
        ? { opacity: 0, x: dirSign * 18, scale: 0.92 }
        : { opacity: 0, x: dirSign * 12 };

  const sideStopExit = isReducedMotion
    ? { opacity: 0, transition: { duration: 0 } }
    : {
        opacity: 0,
        x: dirSign * 16,
        scale: meta.key === "C" ? 1 : 0.88,
        transition: {
          duration: motionTokens.durations.micro,
          ease: motionTokens.easings.exit,
        },
      };

  const sideStopTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? motionTokens.springs.snappy
      : meta.key === "B"
        ? motionTokens.springs.gentle
        : {
            duration: motionTokens.durations.enter,
            ease: motionTokens.easings.enter,
          };

  const modes: { id: ButtonMode; label: string }[] = [
    { id: "send", label: buttonCopy.send },
    { id: "stop", label: buttonCopy.stop },
    { id: "queue", label: buttonCopy.queue },
  ];

  return (
    <MomentOptionCard
      meta={meta}
      replayLabel={copy.replay}
      stateLabel={copy.stateLabel}
      stateValue={modeLabel}
      onReplay={handleReplaySequence}
      extraControls={
        <div className="flex items-center gap-xs">
          {modes.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant={mode === item.id ? "secondary" : "ghost"}
              size="sm"
              onClick={() => selectMode(item.id)}
              className="rounded-full px-sm font-label text-label rtl:font-label-ar rtl:text-label-ar motion-reduce:transition-none"
            >
              {item.label}
            </Button>
          ))}
        </div>
      }
    >
      <div className="flex min-h-40 flex-col justify-center gap-md rounded-lg border border-border bg-surface p-md">
        {/* Mini Composer bar */}
        <div className="flex min-h-composer-height items-center justify-between gap-sm rounded-xl border border-border bg-surface-elevated px-lg py-sm">
          <span className="truncate font-body-sm text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar">
            {isQueue ? buttonCopy.draftFilled : buttonCopy.draftEmpty}
          </span>

          <div className="flex shrink-0 items-center gap-sm">
            {/* Outlined side Stop button that appears beside Queue */}
            <AnimatePresence initial={false}>
              {isQueue ? (
                <motion.div
                  key="side-stop"
                  initial={sideStopInitial}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={sideStopExit}
                  transition={sideStopTransition}
                >
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-lg"
                    aria-label={buttonCopy.stop}
                    onClick={() => selectMode("send")}
                    className="rounded-full bg-surface-elevated text-on-surface hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted"
                  >
                    <Square
                      className="size-md fill-current"
                      aria-hidden="true"
                    />
                  </Button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            {/* Persistent main primary circle (same DOM element across Send / Stop / Queue) */}
            <motion.div
              key={meta.key === "B" ? `detent-${pulseCount}` : "stable-main"}
              initial={
                meta.key === "B" && pulseCount > 0 && !isReducedMotion
                  ? { scale: 0.92 }
                  : false
              }
              animate={{ scale: 1 }}
              transition={
                isReducedMotion ? { duration: 0 } : motionTokens.springs.snappy
              }
            >
              <Button
                type="button"
                size="icon-lg"
                aria-label={modeLabel}
                onClick={() =>
                  selectMode(
                    mode === "send"
                      ? "stop"
                      : mode === "stop"
                        ? "queue"
                        : "send",
                  )
                }
                className={`relative overflow-hidden rounded-full hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none ${
                  meta.key === "B" && isStop ? "ring-2 ring-accent" : ""
                }`}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={mode}
                    initial={iconInitial}
                    animate={{ opacity: 1, scale: 1, x: 0, rotate: 0 }}
                    exit={iconExit}
                    transition={iconTransition}
                    className="inline-flex items-center justify-center"
                  >
                    {isStop ? (
                      <Square
                        className="size-md fill-current"
                        aria-hidden="true"
                      />
                    ) : isQueue ? (
                      <ListPlus
                        className="size-lg rtl:-scale-x-100"
                        aria-hidden="true"
                      />
                    ) : (
                      <SendHorizontal
                        className="size-lg rtl:-scale-x-100"
                        aria-hidden="true"
                      />
                    )}
                  </motion.span>
                </AnimatePresence>
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </MomentOptionCard>
  );
};

interface ComposerButtonSectionProps {
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

export const ComposerButtonSection = ({
  locale,
  isReducedMotion,
  globalReplayToken,
}: ComposerButtonSectionProps) => {
  const buttonCopy = PROTOTYPE_COPY[locale].moments.buttons;

  return (
    <section id="moment-buttons" className="scroll-mt-24 space-y-lg">
      <div className="space-y-xs">
        <h2 className="font-heading-lg text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-heading-lg-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {buttonCopy.title}
        </h2>
        <p className="max-w-message-max-width font-body-md text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {buttonCopy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-lg xl:grid-cols-3">
        {buttonCopy.options.map((option) => (
          <ComposerButtonStage
            key={option.key as OptionKey}
            meta={option}
            locale={locale}
            isReducedMotion={isReducedMotion}
            globalReplayToken={globalReplayToken}
          />
        ))}
      </div>
    </section>
  );
};
