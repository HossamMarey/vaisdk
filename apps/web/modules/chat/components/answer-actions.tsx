import { useTranslations } from "next-intl";
import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { CopyButton } from "@/common/components/features/copy-button";
import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
interface AnswerActionsProps {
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
  children,
  text,
  onRegenerate,
}: AnswerActionsProps) => {
  const t = useTranslations("chat");

  if (!children && !text && !onRegenerate) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-xs">
      {children}
      {text ? (
        <CopyButton
          text={text}
          copyLabel={t("copyLabel")}
          copiedLabel={t("copiedLabel")}
        />
      ) : null}
      {onRegenerate ? (
        <IconTooltip label={t("regenerateLabel")}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={t("regenerateLabel")}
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
