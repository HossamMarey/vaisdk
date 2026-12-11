"use client";

import { type ReactElement, useEffect, useState } from "react";

import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/common/components/ui/tooltip";
import { useLocale } from "@/common/hooks/use-locale";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

const FOCUS_NAVIGATION_KEYS = new Set([
  "Tab",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Home",
  "End",
]);

let isKeyboardNavigation = false;
let activeListeners = 0;

const handleDocumentKeyDown = (event: KeyboardEvent) => {
  isKeyboardNavigation = FOCUS_NAVIGATION_KEYS.has(event.key);
};

const clearKeyboardNavigation = () => {
  isKeyboardNavigation = false;
};

const subscribeKeyboardNavigation = () => {
  if (activeListeners === 0) {
    document.addEventListener("keydown", handleDocumentKeyDown, true);
    document.addEventListener("keyup", clearKeyboardNavigation, true);
    document.addEventListener("pointerdown", clearKeyboardNavigation, true);
    document.addEventListener("mousedown", clearKeyboardNavigation, true);
  }
  activeListeners += 1;

  return () => {
    activeListeners -= 1;
    if (activeListeners === 0) {
      document.removeEventListener("keydown", handleDocumentKeyDown, true);
      document.removeEventListener("keyup", clearKeyboardNavigation, true);
      document.removeEventListener(
        "pointerdown",
        clearKeyboardNavigation,
        true,
      );
      document.removeEventListener("mousedown", clearKeyboardNavigation, true);
      isKeyboardNavigation = false;
    }
  };
};

interface IconTooltipProps {
  /** What the tooltip says; matches the icon button's accessible name. */
  label: string;
  /** How long the pointer rests before it opens, in ms. At once if unset. */
  delayDuration?: number;
  children: ReactElement;
}

/**
 * Tooltip for an icon-only control: opens on hover or keyboard navigation,
 * stays closed when code moves focus, and lets Escape dismiss it without
 * closing anything behind it.
 */
export const IconTooltip = ({
  label,
  delayDuration,
  children,
}: IconTooltipProps) => {
  const locale = useLocale();
  const [isOpen, setIsOpen] = useState(false);

  useEffect(subscribeKeyboardNavigation, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown, { capture: true });

    return () =>
      document.removeEventListener("keydown", handleKeyDown, { capture: true });
  }, [isOpen]);

  return (
    <Tooltip
      open={isOpen}
      onOpenChange={setIsOpen}
      delayDuration={delayDuration}
      disableHoverableContent
    >
      <TooltipTrigger
        asChild
        onFocus={(event) => {
          if (!isKeyboardNavigation) {
            event.preventDefault();
          }
        }}
      >
        {children}
      </TooltipTrigger>
      <TooltipContent
        lang={locale}
        dir={LOCALE_DIRECTIONS[locale]}
        className="pointer-events-none motion-reduce:animate-none"
      >
        {label}
      </TooltipContent>
    </Tooltip>
  );
};
