"use client";

import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { Bubble, BubbleContent } from "@/common/components/ui/bubble";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { MomentOptionCard } from "./moment-option-card";
import {
  PROTOTYPE_COPY,
  type OptionKey,
  type OptionMeta,
} from "./prototype-copy.const";

interface MessageCaretStageProps {
  meta: OptionMeta;
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

const MessageCaretStage = ({
  meta,
  locale,
  isReducedMotion,
  globalReplayToken,
}: MessageCaretStageProps) => {
  const copy = PROTOTYPE_COPY[locale];
  const messageCopy = copy.moments.messages;
  const words = messageCopy.assistantWords;
  const isRtl = LOCALE_DIRECTIONS[locale] === "rtl";
  const dirSign = isRtl ? -1 : 1;

  const [replayCount, setReplayCount] = useState(0);
  const [visibleWords, setVisibleWords] = useState(words.length);
  const [isStreaming, setIsStreaming] = useState(true);
  const intervalRef = useRef<number | null>(null);

  const stopStream = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => stopStream, [stopStream]);

  // Keep word count aligned when switching locales.
  useEffect(() => {
    stopStream();
    setVisibleWords(words.length);
    setIsStreaming(true);
  }, [words.length, stopStream]);

  const handleReplay = useCallback(() => {
    stopStream();
    setReplayCount((count) => count + 1);

    if (isReducedMotion) {
      setVisibleWords(words.length);
      setIsStreaming(true);
      return;
    }

    setVisibleWords(1);
    setIsStreaming(true);

    const stepMs = motionTokens.durations.stagger * 1000;
    intervalRef.current = window.setInterval(() => {
      setVisibleWords((current) => {
        if (current >= words.length) {
          stopStream();
          return words.length;
        }
        return current + 1;
      });
    }, stepMs);
  }, [isReducedMotion, stopStream, words.length]);

  useEffect(() => {
    if (globalReplayToken > 0) {
      handleReplay();
    }
  }, [globalReplayToken, handleReplay]);

  const shouldAnimateEntrance = replayCount > 0 && !isReducedMotion;
  const isActivelyTyping = visibleWords < words.length;

  const userInitial = !shouldAnimateEntrance
    ? false
    : meta.key === "A"
      ? { opacity: 0, y: 10 }
      : meta.key === "B"
        ? { opacity: 0, x: dirSign * 16 }
        : { opacity: 0, y: 8, scale: 0.96 };

  const userTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? {
          duration: motionTokens.durations.enter,
          ease: motionTokens.easings.enter,
        }
      : meta.key === "B"
        ? motionTokens.springs.gentle
        : motionTokens.springs.snappy;

  const assistantInitial = !shouldAnimateEntrance
    ? false
    : meta.key === "A"
      ? { opacity: 0, y: 6 }
      : meta.key === "B"
        ? { opacity: 0, x: -dirSign * 12 }
        : { opacity: 0 };

  const assistantTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "C"
      ? {
          duration: motionTokens.durations.micro,
          ease: motionTokens.easings.standard,
          delay: motionTokens.durations.stagger,
        }
      : {
          duration: motionTokens.durations.enter,
          ease: motionTokens.easings.enter,
          delay: motionTokens.durations.stagger,
        };

  const renderedText = words.slice(0, visibleWords).join(" ");

  const caretNode =
    meta.key === "A" ? (
      <span
        aria-hidden="true"
        className="prototype-caret-breathe ms-xs inline-block h-4 w-1 rounded-full bg-primary align-middle"
      />
    ) : meta.key === "B" ? (
      <span
        aria-hidden="true"
        className="prototype-caret-pulse-dot ms-xs inline-block size-2 rounded-full bg-primary align-middle"
      />
    ) : (
      <span
        aria-hidden="true"
        className="prototype-caret-hairline ms-xs inline-block h-4 w-0.5 bg-primary align-middle"
      />
    );

  return (
    <MomentOptionCard
      meta={meta}
      replayLabel={copy.replay}
      stateLabel={copy.stateLabel}
      stateValue={
        isActivelyTyping || isStreaming
          ? copy.streamingLabel
          : copy.settledLabel
      }
      onReplay={handleReplay}
    >
      <div className="flex min-h-56 flex-col justify-between gap-md rounded-lg border border-border bg-surface p-md">
        <div className="flex flex-col gap-md">
          {/* User Message entering */}
          <motion.div
            key={`user-${replayCount}`}
            initial={userInitial}
            animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            transition={userTransition}
            className="flex justify-end"
          >
            <Bubble variant="muted" align="end">
              <BubbleContent className="rounded-lg bg-surface-muted px-md py-sm font-body-sm text-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar">
                {messageCopy.userMessage}
              </BubbleContent>
            </Bubble>
          </motion.div>

          {/* Assistant Answer entering + CSS streaming caret */}
          <motion.div
            key={`assistant-${replayCount}`}
            initial={assistantInitial}
            animate={{ opacity: 1, x: 0, y: 0 }}
            transition={assistantTransition}
            className="text-start font-body-md text-body-md leading-body-md text-on-surface rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar"
          >
            <p>
              <span>{renderedText}</span>
              {isStreaming ? caretNode : null}
            </p>
          </motion.div>
        </div>
      </div>
    </MomentOptionCard>
  );
};

interface MessageCaretSectionProps {
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

export const MessageCaretSection = ({
  locale,
  isReducedMotion,
  globalReplayToken,
}: MessageCaretSectionProps) => {
  const messageCopy = PROTOTYPE_COPY[locale].moments.messages;

  return (
    <section id="moment-messages" className="scroll-mt-24 space-y-lg">
      <div className="space-y-xs">
        <h2 className="font-heading-lg text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-heading-lg-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {messageCopy.title}
        </h2>
        <p className="max-w-message-max-width font-body-md text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {messageCopy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-lg xl:grid-cols-3">
        {messageCopy.options.map((option) => (
          <MessageCaretStage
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
