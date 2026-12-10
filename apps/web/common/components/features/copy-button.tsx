"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";

import { Button } from "@/common/components/ui/button";

/** How long the Copy button says it worked. */
const COPIED_NOTICE_MS = 2000;

interface CopyButtonProps {
  /** What goes on the clipboard. */
  text: string;
  copyLabel: string;
  copiedLabel: string;
}

export const CopyButton = ({
  text,
  copyLabel,
  copiedLabel,
}: CopyButtonProps) => {
  const [isCopied, setIsCopied] = useState(false);
  const label = isCopied ? copiedLabel : copyLabel;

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

  return (
    <Button
      variant="ghost"
      size={isCopied ? "lg" : "icon-lg"}
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void handleCopy()}
      className="rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none"
    >
      {isCopied ? (
        <>
          <Check className="size-lg text-success" aria-hidden="true" />
          <span className="text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
            {copiedLabel}
          </span>
        </>
      ) : (
        <Copy className="size-lg" aria-hidden="true" />
      )}
    </Button>
  );
};
