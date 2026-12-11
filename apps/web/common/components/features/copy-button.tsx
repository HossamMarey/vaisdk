"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import { cn } from "@/common/utils/cn.util";

/** How long the Copy button says it worked. */
const COPIED_NOTICE_MS = 2000;

interface CopyButtonProps {
  /** What goes on the clipboard. */
  text: string;
  copyLabel: string;
  copiedLabel: string;
  /**
   * Short words always shown beside the icon, in a smaller button, as in a
   * code block's header. The labels above stay its accessible name. Without
   * them the button is only an icon until it has copied.
   */
  caption?: { copy: string; copied: string };
}

export const CopyButton = ({
  text,
  copyLabel,
  copiedLabel,
  caption,
}: CopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const label = isCopied ? copiedLabel : copyLabel;
  const Icon = isCopied ? Check : Copy;
  const idleText = caption?.copy;
  const copiedText = caption?.copied ?? copiedLabel;
  const visibleText = isCopied ? copiedText : idleText;
  const iconSizeWithText = isCopied ? "lg" : "icon-lg";

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const timer = setTimeout(() => setIsCopied(false), COPIED_NOTICE_MS);

    return () => clearTimeout(timer);
  }, [isCopied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setIsCopied(true);
    } catch {
      // The browser refused, so don't say it worked.
    }
  };

  const button = (
    <Button
      variant="ghost"
      size={caption ? "sm" : iconSizeWithText}
      type="button"
      aria-label={label}
      onClick={() => void handleCopy()}
      className={cn(
        "rounded-md text-on-surface-muted hover:text-on-surface motion-reduce:transition-none",
        caption ? "hover:bg-surface" : "hover:bg-surface-muted",
      )}
    >
      <Icon
        className={cn(
          "shrink-0",
          caption ? "size-md" : "size-lg",
          isCopied && "text-success",
        )}
        aria-hidden="true"
      />
      {visibleText ? (
        <span className="font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
          {visibleText}
        </span>
      ) : null}
    </Button>
  );

  return caption ? button : <IconTooltip label={label}>{button}</IconTooltip>;
};
