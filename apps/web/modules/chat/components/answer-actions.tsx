import { RefreshCw } from "lucide-react";

import { Button } from "@/common/components/ui/button";

import { CopyButton } from "./copy-button";

interface AnswerActionsProps {
  /** The Answer's text. Copy is left out when there is none. */
  text?: string;
  copyLabel: string;
  copiedLabel: string;
  regenerateLabel: string;
  /** Left out when this Answer can't be regenerated. */
  onRegenerate?: (() => void) | undefined;
}

/** What the person can do with an Answer that isn't streaming. */
export const AnswerActions = ({
  text,
  copyLabel,
  copiedLabel,
  regenerateLabel,
  onRegenerate,
}: AnswerActionsProps) => {
  if (!text && !onRegenerate) {
    return null;
  }

  return (
    <div className="flex items-center gap-xs">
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
