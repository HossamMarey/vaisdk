"use client";

import { ArrowDown } from "lucide-react";
import type { MouseEvent } from "react";
import { useStore } from "zustand";

import { CHAT_COPY } from "@sahm/i18n";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import { cn } from "@/common/utils/cn.util";
import type { Locale } from "@/config/locales.const";

import type { FollowScroll } from "../services/follow-scroll.service";

interface ScrollToBottomButtonProps {
  followScroll: FollowScroll;
  locale: Locale;
  /** Called when the button had keyboard focus and goes away. */
  onFocusLost: () => void;
}

/**
 * Floats over the end of the Conversation while the person is away from it, and
 * takes them back. It says so when something new is down there.
 */
export const ScrollToBottomButton = ({
  followScroll,
  locale,
  onFocusLost,
}: ScrollToBottomButtonProps) => {
  const isAway = useStore(followScroll.store, (state) => state.isAway);
  const hasNewContent = useStore(
    followScroll.store,
    (state) => state.hasNewContent,
  );

  if (!isAway) {
    return null;
  }
  const copy = CHAT_COPY[locale];
  const handleClick = ({ detail }: MouseEvent) => {
    followScroll.resume({ isSmooth: true });
    // No clicks means the keyboard pressed it. A tap would open a phone's
    // keyboard if it moved focus to the composer.
    if (detail === 0) {
      onFocusLost();
    }
  };

  const button = (
    <Button
      variant="outline"
      size="lg"
      type="button"
      aria-label={hasNewContent ? undefined : copy.scrollToBottomLabel}
      onClick={handleClick}
      className={cn(
        "pointer-events-auto min-w-9 rounded-full bg-surface-elevated text-on-surface shadow-md hover:bg-surface-muted dark:bg-surface-elevated dark:hover:bg-surface-muted motion-reduce:transition-none",
        hasNewContent &&
          "px-md font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar",
      )}
    >
      <ArrowDown className="size-lg" aria-hidden="true" />
      {hasNewContent ? copy.newContentLabel : null}
    </Button>
  );

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-sm flex justify-center">
      {hasNewContent ? (
        button
      ) : (
        <IconTooltip label={copy.scrollToBottomLabel}>{button}</IconTooltip>
      )}
    </div>
  );
};
