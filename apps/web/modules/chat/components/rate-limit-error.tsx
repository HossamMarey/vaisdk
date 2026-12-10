"use client";

import { Clock, RotateCw, Square } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import { CHAT_COPY } from "@sahm/i18n";

import { FilledCopy } from "@/common/components/features/filled-copy";
import type { Locale } from "@/config/locales.const";

import { MAX_AUTO_RETRY_SECONDS } from "../constants/chat.const";
import { useCountdown } from "../hooks/use-countdown";
import { ErrorCard } from "./error-card";

interface RateLimitErrorProps {
  locale: Locale;
  /** Seconds the Provider says to wait. */
  retryAfter: number;
  /** Left out while asking again isn't allowed, which also ends the wait. */
  onRetry?: (() => void) | undefined;
  /**
   * Left out once the one automatic retry is used up. `hasFocus` says the person
   * was on this card, which the retry takes away.
   */
  onAutoRetry?: ((hasFocus: boolean) => void) | undefined;
  /** Called when the person stops the countdown, taking the Stop button away. */
  onCancel: () => void;
}

/**
 * Counts down a rate limit, then asks again by itself, unless the wait is long
 * or the person stops it. Anything that takes the card away stops it too.
 */
export const RateLimitError = ({
  locale,
  retryAfter,
  onRetry,
  onAutoRetry,
  onCancel,
}: RateLimitErrorProps) => {
  const secondsLeft = useCountdown(retryAfter);
  const [isRetryingByItself, setIsRetryingByItself] = useState(
    () => onAutoRetry !== undefined && retryAfter <= MAX_AUTO_RETRY_SECONDS,
  );
  const cardRef = useRef<HTMLDivElement>(null);
  // Cancelled for good, so it doesn't come back when asking is allowed again.
  if (isRetryingByItself && !onRetry) {
    setIsRetryingByItself(false);
  }
  const isDue = isRetryingByItself && secondsLeft === 0;
  const handleDue = useEffectEvent(() =>
    onAutoRetry?.(cardRef.current?.contains(document.activeElement) ?? false),
  );
  const copy = CHAT_COPY[locale];
  const countdown = isRetryingByItself
    ? copy.retryingInLabel
    : secondsLeft > 0
      ? copy.tryAgainInLabel
      : undefined;

  useEffect(() => {
    if (isDue) {
      handleDue();
    }
  }, [isDue]);

  const handleStop = () => {
    setIsRetryingByItself(false);
    onCancel();
  };

  return (
    <ErrorCard
      ref={cardRef}
      tone="warning"
      icon={Clock}
      message={copy.errors.rate_limited}
      detail={
        countdown ? (
          // A timer isn't read out each time it changes, though the alert is.
          <p role="timer" aria-live="off" className="text-on-surface-muted">
            <FilledCopy template={countdown}>
              <bdi>{secondsLeft}</bdi>
            </FilledCopy>
          </p>
        ) : null
      }
      actions={[
        ...(onRetry
          ? [{ label: copy.retryNowLabel, icon: RotateCw, onClick: onRetry }]
          : []),
        ...(isRetryingByItself
          ? [{ label: copy.stopLabel, icon: Square, onClick: handleStop }]
          : []),
      ]}
    />
  );
};
