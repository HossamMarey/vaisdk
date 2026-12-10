import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/common/components/ui/button";

import { CopyButton } from "./copy-button";

interface AnswerActionsProps {
  /** Shown first, such as the label of an Answer that ended early. */
  children?: ReactNode;
  /** The Answer's text. Copy is left out when there is none. */
  text?: string;
  copyLabel: string;
  copiedLabel: string;
  regenerateLabel: string;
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
  copyLabel,
  copiedLabel,
  regenerateLabel,
  onRegenerate,
}: AnswerActionsProps) => {
  if (!children && !text && !onRegenerate) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-xs">
      {children}
      {text ? (
        <CopyButton
          text={text}
          copyLabel={copyLabel}
          copiedLabel={copiedLabel}
        />
      ) : null}
      {onRegenerate ? (
        <Button
          variant="ghost"
          size="icon-lg"
          type="button"
          aria-label={regenerateLabel}
          title={regenerateLabel}
          onClick={onRegenerate}
          className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
        >
          <RefreshCw className="size-lg" aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
};
