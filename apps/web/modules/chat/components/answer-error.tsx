"use client";

import { useTranslations } from "next-intl";
import {
  ArrowLeftRight,
  CircleAlert,
  KeyRound,
  ListFilter,
  Pencil,
  RotateCw,
  SquarePen,
  WifiOff,
} from "lucide-react";
import { useState } from "react";

import { DEFAULT_RETRY_AFTER_SECONDS } from "@sahm/shared";
import type { ErrorResponse, ProviderErrorCode } from "@sahm/shared";

import { useAiSettings } from "@/modules/ai-settings";

import { useErrorId } from "../hooks/use-error-id";
import { useIsOnline } from "../hooks/use-is-online";
import { ErrorCard } from "./error-card";
import type { ErrorCardAction } from "./error-card";
import { RateLimitError } from "./rate-limit-error";

interface AnswerErrorProps {
  failure: ErrorResponse;
  /** Asks for the Answer again. Left out while that isn't allowed. */
  onRetry?: (() => void) | undefined;
  /** Left out once the one automatic retry is used up. */
  onAutoRetry?: ((hasFocus: boolean) => void) | undefined;
  /** Called when the person stops the automatic retry. */
  onCancelRetry: () => void;
  onNewConversation: () => void;
  onEditMessage: () => void;
}

/** The card for a failed Answer: what happened, and what fixes it. */
export const AnswerError = ({
  failure,
  onRetry,
  onAutoRetry,
  onCancelRetry,
  onNewConversation,
  onEditMessage,
}: AnswerErrorProps) => {
  const { settings, openDialog, openModelPicker } = useAiSettings();
  const [failedSettings] = useState(settings);
  const isOnline = useIsOnline();
  const errorId = useErrorId(failure);
  const t = useTranslations("chat");
  const { error: code } = failure;

  if (code === "rate_limited") {
    return (
      <RateLimitError
        retryAfter={failure.retryAfter ?? DEFAULT_RETRY_AFTER_SECONDS}
        onRetry={onRetry}
        onAutoRetry={onAutoRetry}
        onCancel={onCancelRetry}
      />
    );
  }

  const retry = onRetry
    ? [{ label: t("retryLabel"), icon: RotateCw, onClick: onRetry }]
    : [];
  // A new key, Provider or Model may well work, so then offer to ask again.
  const retryOnceChanged = settings === failedSettings ? [] : retry;
  const actions: Record<
    Exclude<ProviderErrorCode, "rate_limited">,
    ErrorCardAction[]
  > = {
    invalid_key: [
      { label: t("changeKeyLabel"), icon: KeyRound, onClick: openDialog },
      ...retryOnceChanged,
    ],
    insufficient_quota: [
      {
        label: t("changeKeyOrProviderLabel"),
        icon: KeyRound,
        onClick: openDialog,
      },
      ...retryOnceChanged,
    ],
    model_not_found: [
      {
        label: t("pickModelLabel"),
        icon: ListFilter,
        onClick: openModelPicker,
      },
      ...retryOnceChanged,
    ],
    context_too_long: [
      {
        label: t("newConversationLabel"),
        icon: SquarePen,
        onClick: onNewConversation,
      },
    ],
    provider_unavailable: [
      ...retry,
      {
        label: t("switchProviderLabel"),
        icon: ArrowLeftRight,
        onClick: openDialog,
      },
    ],
    content_filtered: [
      { label: t("editMessageLabel"), icon: Pencil, onClick: onEditMessage },
    ],
    network: retry.map((action) => ({ ...action, isDisabled: !isOnline })),
    unknown: retry,
  };

  return (
    <ErrorCard
      icon={code === "network" ? WifiOff : CircleAlert}
      message={t(`errors.${code}`)}
      detail={
        errorId ? (
          <p className="text-on-surface-muted">
            {t("errorIdLabel")}{" "}
            <bdi dir="ltr" lang="en" className="font-code">
              {errorId}
            </bdi>
          </p>
        ) : null
      }
      actions={actions[code]}
    />
  );
};
