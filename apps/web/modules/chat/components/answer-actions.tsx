import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { CHAT_COPY } from "@sahm/i18n";

import { CopyButton } from "@/common/components/features/copy-button";
import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

interface AnswerActionsProps {
  locale: Locale;
  /** Shown first, such as the label of an Answer that ended early. */
  children?: ReactNode;
  /** The Answer's text. Copy is left out when there is none. */
  text?: string;
  /** Left out when this Answer can't be regenerated. */
  onRegenerate?: (() => void) | undefined;
}

/**
 * Under an Answer that isn't streaming: how it ended, if early, and what the
 * person can do with it.
 */
export const AnswerActions = ({
  locale,
  children,
  text,
  onRegenerate,
}: AnswerActionsProps) => {
  if (!children && !text && !onRegenerate) {
    return null;
  }
  const copy = CHAT_COPY[locale];

  return (
    <div className="flex flex-wrap items-center gap-xs">
      {children}
      {text ? (
        <CopyButton
          text={text}
          copyLabel={copy.copyLabel}
          copiedLabel={copy.copiedLabel}
        />
      ) : null}
      {onRegenerate ? (
        <IconTooltip label={copy.regenerateLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.regenerateLabel}
            onClick={onRegenerate}
            className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
          >
            <RefreshCw className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
      ) : null}
    </div>
  );
};
