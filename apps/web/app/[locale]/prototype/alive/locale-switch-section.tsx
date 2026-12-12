"use client";

import { Languages, SendHorizontal } from "lucide-react";
import { motion } from "motion/react";
import { useCallback, useEffect, useState } from "react";

import { motionTokens } from "@sahm/brand/motion";

import { Bubble, BubbleContent } from "@/common/components/ui/bubble";
import { Button } from "@/common/components/ui/button";
import {
  LOCALE_DIRECTIONS,
  LOCALE_NAMES,
  OTHER_LOCALES,
  type Locale,
} from "@/config/locales.const";

import { HoopoeStandIn } from "./hoopoe-stand-in";
import { MomentOptionCard } from "./moment-option-card";
import {
  PROTOTYPE_COPY,
  type OptionKey,
  type OptionMeta,
} from "./prototype-copy.const";

interface LocaleOptionStageProps {
  meta: OptionMeta;
  pageLocale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

const LocaleOptionStage = ({
  meta,
  pageLocale,
  isReducedMotion,
  globalReplayToken,
}: LocaleOptionStageProps) => {
  const pageCopy = PROTOTYPE_COPY[pageLocale];
  const [previewLocale, setPreviewLocale] = useState<Locale>(pageLocale);
  const [flipCount, setFlipCount] = useState(0);

  // Sync local preview when the page-level locale changes.
  useEffect(() => {
    setPreviewLocale(pageLocale);
  }, [pageLocale]);

  const handleFlip = useCallback(() => {
    setPreviewLocale((current) => OTHER_LOCALES[current]);
    setFlipCount((count) => count + 1);
  }, []);

  useEffect(() => {
    if (globalReplayToken > 0) {
      handleFlip();
    }
  }, [globalReplayToken, handleFlip]);

  const previewCopy = PROTOTYPE_COPY[previewLocale].moments.locale;
  const previewDir = LOCALE_DIRECTIONS[previewLocale];
  const isPreviewRtl = previewDir === "rtl";
  const dirSign = isPreviewRtl ? -1 : 1;
  const targetLocale = OTHER_LOCALES[previewLocale];

  // Note: Never pass `key={previewLocale}` so elements stay mounted (ADR 0010).
  const hasFlipped = flipCount > 0 && !isReducedMotion;

  const contentAnimate = !hasFlipped
    ? { opacity: 1, x: 0 }
    : meta.key === "A"
      ? { opacity: [0.45, 1], x: [dirSign * 10, 0] }
      : meta.key === "B"
        ? { opacity: [0.35, 1], x: [-dirSign * 18, 0] }
        : { opacity: [isPreviewRtl ? 0.64 : 0.65, 1], x: 0 };

  const contentTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "A"
      ? {
          duration: motionTokens.durations.enter,
          ease: motionTokens.easings.enter,
        }
      : meta.key === "B"
        ? motionTokens.springs.gentle
        : {
            duration: motionTokens.durations.micro,
            ease: motionTokens.easings.standard,
          };

  // Mascot perches at inline-end above the composer, flying across on flip.
  const mascotX = isPreviewRtl ? -96 : 96;
  const mascotAnimate =
    meta.key === "B" && hasFlipped
      ? { x: mascotX, y: [0, -14, 0] }
      : { x: mascotX, y: 0 };

  const mascotTransition = isReducedMotion
    ? { duration: 0 }
    : meta.key === "B"
      ? {
          duration: motionTokens.durations.enter,
          ease: motionTokens.easings.enter,
        }
      : motionTokens.springs.flight;

  return (
    <MomentOptionCard
      meta={meta}
      replayLabel={pageCopy.flipLocale}
      stateLabel={pageCopy.stateLabel}
      stateValue={`${previewLocale.toUpperCase()} (${previewDir.toUpperCase()})`}
      onReplay={handleFlip}
    >
      {/* Mounted container whose dir + lang flip in place (no remounting) */}
      <div
        lang={previewLocale}
        dir={previewDir}
        className="flex min-h-64 flex-col justify-between overflow-hidden rounded-lg border border-border bg-surface"
      >
        {/* Mini Header */}
        <motion.div
          animate={contentAnimate}
          transition={contentTransition}
          className="flex items-center justify-between border-b border-border bg-surface-elevated px-md py-sm"
        >
          <span className="font-heading-sm text-heading-sm font-semibold text-on-surface rtl:font-heading-sm-ar rtl:text-heading-sm-ar">
            {previewCopy.brandName}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleFlip}
            className="gap-xs rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            <Languages className="size-3.5" aria-hidden="true" />
            <span lang={targetLocale}>{LOCALE_NAMES[targetLocale]}</span>
          </Button>
        </motion.div>

        {/* Mini Conversation body */}
        <motion.div
          animate={contentAnimate}
          transition={contentTransition}
          className="flex flex-1 flex-col justify-center gap-sm p-md"
        >
          <div className="flex justify-end">
            <Bubble variant="muted" align="end">
              <BubbleContent className="rounded-lg bg-surface-muted px-md py-xs font-body-sm text-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar">
                {previewCopy.userPrompt}
              </BubbleContent>
            </Bubble>
          </div>
          <p className="text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
            {previewCopy.assistantSnippet}
          </p>
        </motion.div>

        {/* Mini Composer with perched Hoopoe flying across on flip */}
        <div className="relative px-md pb-md pt-lg">
          <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
            <motion.div
              initial={false}
              animate={mascotAnimate}
              transition={mascotTransition}
            >
              <HoopoeStandIn
                size="perched"
                isRtl={isPreviewRtl}
                isFlying={hasFlipped}
                isReducedMotion={isReducedMotion}
              />
            </motion.div>
          </div>

          <div className="flex items-center justify-between gap-sm rounded-xl border border-border bg-surface-elevated px-md py-xs">
            <span className="truncate font-body-sm text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar">
              {previewCopy.composerHint}
            </span>
            <motion.div
              initial={false}
              animate={{ scaleX: isPreviewRtl ? -1 : 1 }}
              transition={
                isReducedMotion
                  ? { duration: 0 }
                  : meta.key === "B"
                    ? motionTokens.springs.snappy
                    : { duration: 0 }
              }
            >
              <Button
                type="button"
                size="icon-sm"
                aria-label={previewCopy.composerHint}
                onClick={handleFlip}
                className="shrink-0 rounded-full hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none"
              >
                <SendHorizontal className="size-3.5" aria-hidden="true" />
              </Button>
            </motion.div>
          </div>
        </div>
      </div>
    </MomentOptionCard>
  );
};

interface LocaleSwitchSectionProps {
  locale: Locale;
  isReducedMotion: boolean;
  globalReplayToken: number;
}

export const LocaleSwitchSection = ({
  locale,
  isReducedMotion,
  globalReplayToken,
}: LocaleSwitchSectionProps) => {
  const localeCopy = PROTOTYPE_COPY[locale].moments.locale;

  return (
    <section id="moment-locale" className="scroll-mt-24 space-y-lg">
      <div className="space-y-xs">
        <h2 className="font-heading-lg text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-heading-lg-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {localeCopy.title}
        </h2>
        <p className="max-w-message-max-width font-body-md text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {localeCopy.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-lg xl:grid-cols-3">
        {localeCopy.options.map((option) => (
          <LocaleOptionStage
            key={option.key as OptionKey}
            meta={option}
            pageLocale={locale}
            isReducedMotion={isReducedMotion}
            globalReplayToken={globalReplayToken}
          />
        ))}
      </div>
    </section>
  );
};
