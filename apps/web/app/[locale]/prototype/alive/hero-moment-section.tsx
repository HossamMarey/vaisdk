"use client";

import { ArrowUpRight, SendHorizontal } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { Bubble, BubbleContent } from "@/common/components/ui/bubble";
import { Button } from "@/common/components/ui/button";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { HoopoeStandIn } from "./hoopoe-stand-in";
import { MomentOptionCard } from "./moment-option-card";
import {
  PROTOTYPE_COPY,
  type OptionKey,
  type OptionMeta,
} from "./prototype-copy.const";

interface HeroOptionStageProps {
  meta: OptionMeta;
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

const HeroOptionStage = ({
  meta,
  locale,
  isReducedMotion,
  globalReplayToken,
}: HeroOptionStageProps) => {
  const copy = PROTOTYPE_COPY[locale];
  const heroCopy = copy.moments.hero;
  const isRtl = LOCALE_DIRECTIONS[locale] === "rtl";
  const dirSign = isRtl ? -1 : 1;

  const [replayCount, setReplayCount] = useState(0);
  const [hasSent, setHasSent] = useState(false);
  const [isFlying, setIsFlying] = useState(false);
  const [sentText, setSentText] = useState(heroCopy.sentMessage);
  const flightTimerRef = useRef<number | null>(null);

  const clearFlightTimer = useCallback(() => {
    if (flightTimerRef.current !== null) {
      window.clearTimeout(flightTimerRef.current);
      flightTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearFlightTimer, [clearFlightTimer]);

  const handleReplayEntrance = useCallback(() => {
    clearFlightTimer();
    setHasSent(false);
    setIsFlying(false);
    setReplayCount((count) => count + 1);
  }, [clearFlightTimer]);

  useEffect(() => {
    if (globalReplayToken > 0) {
      handleReplayEntrance();
    }
  }, [globalReplayToken, handleReplayEntrance]);

  const handleTriggerSend = (promptText: string) => {
    clearFlightTimer();
    setSentText(promptText);
    setHasSent(true);

    if (isReducedMotion) {
      setIsFlying(false);
      return;
    }

    setIsFlying(true);
    flightTimerRef.current = window.setTimeout(() => {
      setIsFlying(false);
    }, motionTokens.durations.hero * 1000);
  };

  const shouldAnimateEntrance = replayCount > 0 && !isReducedMotion;
  const greetingWords = heroCopy.greeting.split(" ");

  const mascotFlightTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? motionTokens.springs.flight
      : meta.key === "B"
        ? {
            duration: motionTokens.durations.hero,
            ease: motionTokens.easings.enter,
          }
        : motionTokens.springs.gentle;

  const mascotHeroTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? motionTokens.springs.gentle
      : meta.key === "B"
        ? motionTokens.springs.flight
        : {
            duration: motionTokens.durations.enter,
            ease: motionTokens.easings.enter,
          };

  // Coordinates for the Hoopoe's fly-down from centered hero to inline-end composer perch.
  const perchedX = dirSign * 116;
  const perchedY = 178;

  const mascotAnimate = hasSent
    ? meta.key === "B" && !isReducedMotion
      ? {
          x: [0, dirSign * 48, perchedX],
          y: [0, 56, perchedY],
          scale: [1, 0.85, 0.54],
          rotate: [0, dirSign * 14, 0],
        }
      : {
          x: perchedX,
          y: perchedY,
          scale: 0.54,
          rotate: 0,
        }
    : {
        x: 0,
        y: 0,
        scale: 1,
        rotate: 0,
      };

  const mascotInitial = shouldAnimateEntrance
    ? meta.key === "A"
      ? { opacity: 0, y: -14, scale: 0.96 }
      : meta.key === "B"
        ? { opacity: 0, y: -22, scale: 0.88, rotate: -dirSign * 8 }
        : { opacity: 0, y: 8, scale: 0.92 }
    : false;

  const getSuggestionInitial = (index: number) => {
    if (!shouldAnimateEntrance) {
      return false as const;
    }
    if (meta.key === "A") {
      return { opacity: 0, x: -dirSign * 14 };
    }
    if (meta.key === "B") {
      return { opacity: 0, y: 12, scale: 0.98 };
    }
    return { opacity: 0, x: -dirSign * 20, y: index === 0 ? 0 : 2 };
  };

  const getSuggestionTransition = (index: number) => {
    if (isReducedMotion) {
      return { duration: 0 };
    }
    const delay = motionTokens.durations.stagger * index;
    if (meta.key === "C") {
      return { ...motionTokens.springs.gentle, delay };
    }
    return {
      duration: motionTokens.durations.enter,
      ease: motionTokens.easings.enter,
      delay,
    };
  };

  return (
    <MomentOptionCard
      meta={meta}
      replayLabel={copy.replay}
      stateLabel={copy.stateLabel}
      stateValue={hasSent ? heroCopy.perchedState : heroCopy.emptyState}
      onReplay={handleReplayEntrance}
      extraControls={
        hasSent ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleReplayEntrance}
            className="rounded-full text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            {copy.reset}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            onClick={() => handleTriggerSend(heroCopy.sentMessage)}
            className="gap-xs rounded-full hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none"
          >
            <SendHorizontal
              className="size-3.5 rtl:-scale-x-100"
              aria-hidden="true"
            />
            <span>{copy.sendFirst}</span>
          </Button>
        )
      }
    >
      <div className="relative flex min-h-80 flex-col justify-between overflow-hidden rounded-lg border border-border bg-surface p-md">
        {/* Mascot layer: starts centered in the hero and flies down to the composer perch */}
        <div className="pointer-events-none relative z-10 flex justify-center pt-xs">
          <motion.div
            key={`mascot-${replayCount}`}
            initial={mascotInitial}
            animate={{ opacity: 1, ...mascotAnimate }}
            transition={hasSent ? mascotFlightTransition : mascotHeroTransition}
          >
            <HoopoeStandIn
              size="hero"
              isRtl={isRtl}
              isFlying={isFlying}
              isReducedMotion={isReducedMotion}
            />
          </motion.div>
        </div>

        {/* Center stage: either Empty Hero (Greeting + Starters) or First Sent Message */}
        <div className="flex flex-1 flex-col justify-center py-sm">
          <AnimatePresence mode="wait" initial={false}>
            {!hasSent ? (
              <motion.div
                key={`hero-body-${replayCount}`}
                exit={
                  isReducedMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : meta.key === "B"
                      ? {
                          opacity: 0,
                          x: -dirSign * 14,
                          transition: {
                            duration: motionTokens.durations.micro,
                            ease: motionTokens.easings.exit,
                          },
                        }
                      : {
                          opacity: 0,
                          y: -6,
                          transition: {
                            duration: motionTokens.durations.micro,
                            ease: motionTokens.easings.exit,
                          },
                        }
                }
                className="space-y-md"
              >
                {/* Greeting: whole phrase in A/C, Arabic-safe word-by-word in B */}
                <div className="text-center">
                  {meta.key === "B" ? (
                    <p className="flex flex-wrap justify-center gap-x-xs font-heading-md text-heading-md leading-heading-md font-semibold text-on-surface rtl:font-heading-md-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar">
                      {greetingWords.map((word, index) => (
                        <motion.span
                          key={`${word}-${index}`}
                          initial={
                            shouldAnimateEntrance
                              ? { opacity: 0, x: -dirSign * 8, y: 4 }
                              : false
                          }
                          animate={{ opacity: 1, x: 0, y: 0 }}
                          transition={
                            isReducedMotion
                              ? { duration: 0 }
                              : {
                                  duration: motionTokens.durations.enter,
                                  ease: motionTokens.easings.enter,
                                  delay: motionTokens.durations.stagger * index,
                                }
                          }
                        >
                          {word}
                        </motion.span>
                      ))}
                    </p>
                  ) : (
                    <motion.p
                      initial={
                        shouldAnimateEntrance
                          ? { opacity: 0, y: meta.key === "C" ? 10 : 6 }
                          : false
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={
                        isReducedMotion
                          ? { duration: 0 }
                          : {
                              duration: motionTokens.durations.enter,
                              ease: motionTokens.easings.enter,
                            }
                      }
                      className="font-heading-md text-heading-md leading-heading-md font-semibold text-on-surface rtl:font-heading-md-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar"
                    >
                      {heroCopy.greeting}
                    </motion.p>
                  )}
                </div>

                {/* Starter suggestions revealing from inline-start */}
                <ul className="grid grid-cols-1 gap-xs sm:grid-cols-2">
                  {heroCopy.suggestions.map((suggestion, index) => (
                    <motion.li
                      key={`${suggestion}-${replayCount}`}
                      initial={getSuggestionInitial(index)}
                      animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
                      transition={getSuggestionTransition(index)}
                      className="min-w-0"
                    >
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => handleTriggerSend(suggestion)}
                        className="group h-full w-full items-start justify-between gap-xs rounded-lg border-border bg-surface-elevated px-md py-sm text-start font-body-sm text-body-sm leading-body-sm font-normal whitespace-normal text-on-surface hover:border-primary/40 hover:bg-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar motion-reduce:transition-none"
                      >
                        <span className="min-w-0 flex-1">{suggestion}</span>
                        <ArrowUpRight
                          className="mt-xs size-3.5 shrink-0 text-on-surface-muted transition-colors duration-micro group-hover:text-primary rtl:-scale-x-100 motion-reduce:transition-none"
                          aria-hidden="true"
                        />
                      </Button>
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            ) : (
              <motion.div
                key="sent-preview"
                initial={isReducedMotion ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={
                  isReducedMotion
                    ? { duration: 0 }
                    : {
                        duration: motionTokens.durations.enter,
                        ease: motionTokens.easings.enter,
                      }
                }
                className="flex flex-col items-end gap-sm py-md"
              >
                <Bubble variant="muted" align="end">
                  <BubbleContent className="rounded-lg bg-surface-muted px-md py-sm font-body-sm text-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar">
                    {sentText}
                  </BubbleContent>
                </Bubble>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mini Composer shell at the bottom, where the Hoopoe perches */}
        <motion.div
          initial={false}
          animate={
            hasSent && meta.key === "C" && !isReducedMotion
              ? { y: [4, 0] }
              : { y: 0 }
          }
          transition={
            isReducedMotion
              ? { duration: 0 }
              : {
                  duration: motionTokens.durations.enter,
                  ease: motionTokens.easings.enter,
                }
          }
          className="relative flex items-center justify-between gap-sm rounded-xl border border-border bg-surface-elevated px-md py-sm"
        >
          <span className="truncate font-body-sm text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar">
            {heroCopy.composerPlaceholder}
          </span>
          <Button
            type="button"
            size="icon-sm"
            aria-label={copy.sendFirst}
            onClick={() =>
              hasSent
                ? handleReplayEntrance()
                : handleTriggerSend(heroCopy.sentMessage)
            }
            className="shrink-0 rounded-full hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none"
          >
            <SendHorizontal
              className="size-3.5 rtl:-scale-x-100"
              aria-hidden="true"
            />
          </Button>
        </motion.div>
      </div>
    </MomentOptionCard>
  );
};

interface HeroMomentSectionProps {
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

export const HeroMomentSection = ({
  locale,
  isReducedMotion,
  globalReplayToken,
}: HeroMomentSectionProps) => {
  const heroCopy = PROTOTYPE_COPY[locale].moments.hero;

  return (
    <section id="moment-hero" className="scroll-mt-24 space-y-lg">
      <div className="space-y-xs">
        <h2 className="font-heading-lg text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-heading-lg-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {heroCopy.title}
        </h2>
        <p className="max-w-message-max-width font-body-md text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {heroCopy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-lg xl:grid-cols-3">
        {heroCopy.options.map((option) => (
          <HeroOptionStage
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
