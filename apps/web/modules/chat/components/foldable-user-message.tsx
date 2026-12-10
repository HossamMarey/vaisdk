"use client";

import { ChevronDown } from "lucide-react";
import {
  type FocusEvent,
  type ReactNode,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import { CHAT_COPY } from "@sahm/i18n";

import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { useMessageFold } from "../hooks/use-message-fold";

interface FoldableUserMessageProps {
  messageId: string;
  locale: Locale;
  children: ReactNode;
}

const DEFAULT_FOLD_HEIGHT_REM = 11;
const DEFAULT_ROOT_FONT_SIZE_PX = 16;

interface PendingScrollAnchor {
  scroller: HTMLElement;
  anchor: HTMLElement;
  topBefore: number;
}

/** Nearest vertically scrollable ancestor, if any. */
const findScrollContainer = (element: HTMLElement): HTMLElement | null => {
  let current = element.parentElement;

  while (current) {
    const { overflowY } = getComputedStyle(current);

    if (overflowY === "auto" || overflowY === "scroll") {
      return current;
    }
    current = current.parentElement;
  }

  return null;
};

/** Resolves `--spacing-message-fold-height` to pixels in the current document. */
const readFoldHeightPx = (element: HTMLElement): number => {
  const rootFontSize =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) ||
    DEFAULT_ROOT_FONT_SIZE_PX;
  const raw = getComputedStyle(element)
    .getPropertyValue("--spacing-message-fold-height")
    .trim();

  if (raw.endsWith("rem")) {
    const value = Number.parseFloat(raw);

    if (Number.isFinite(value) && value > 0) {
      return value * rootFontSize;
    }
  }
  if (raw.endsWith("px")) {
    const value = Number.parseFloat(raw);

    if (Number.isFinite(value) && value > 0) {
      return value;
    }
  }

  return DEFAULT_FOLD_HEIGHT_REM * rootFontSize;
};

/**
 * Folds a long user Message to `--spacing-message-fold-height` (~11rem) only
 * when doing so hides at least half of its content.
 */
export const FoldableUserMessage = ({
  messageId,
  locale,
  children,
}: FoldableUserMessageProps) => {
  const { isExpanded, expand, toggle } = useMessageFold(messageId);
  const [canFold, setCanFold] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const clipRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pendingAnchorRef = useRef<PendingScrollAnchor | null>(null);
  const contentId = useId();
  const copy = CHAT_COPY[locale];

  useLayoutEffect(() => {
    const inner = innerRef.current;

    if (!inner) {
      return;
    }

    const measure = () => {
      const foldHeightPx = readFoldHeightPx(inner);
      const fullHeight = inner.getBoundingClientRect().height;

      // Fold only when clipping to foldHeightPx hides at least half of the content.
      setCanFold(fullHeight >= foldHeightPx * 2);
    };

    measure();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(measure);

    observer.observe(inner);

    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (isExpanded && clipRef.current) {
      clipRef.current.scrollTop = 0;
    }

    const pending = pendingAnchorRef.current;

    if (!pending) {
      return;
    }
    pendingAnchorRef.current = null;

    const delta =
      pending.anchor.getBoundingClientRect().top - pending.topBefore;

    if (Math.abs(delta) > 0.5) {
      pending.scroller.scrollTop += delta;
    }
  }, [isExpanded]);

  const isFolded = canFold && !isExpanded;

  const handleToggle = () => {
    const root = rootRef.current;
    const scroller = root ? findScrollContainer(root) : null;

    if (root && scroller) {
      const isTopAboveViewport =
        root.getBoundingClientRect().top < scroller.getBoundingClientRect().top;
      const anchor =
        isExpanded && isTopAboveViewport && buttonRef.current
          ? buttonRef.current
          : root;

      pendingAnchorRef.current = {
        scroller,
        anchor,
        topBefore: anchor.getBoundingClientRect().top,
      };
    }

    toggle();
  };

  const handleContentFocusCapture = (event: FocusEvent<HTMLDivElement>) => {
    if (!isFolded || !(event.target instanceof HTMLElement)) {
      return;
    }

    const clip = clipRef.current;

    if (!clip) {
      return;
    }

    const clipRect = clip.getBoundingClientRect();
    const targetRect = event.target.getBoundingClientRect();
    const isHiddenPart =
      clip.scrollTop > 0 ||
      targetRect.bottom > clipRect.bottom + 1 ||
      targetRect.top < clipRect.top - 1;

    if (isHiddenPart) {
      clip.scrollTop = 0;
      expand();
    }
  };

  return (
    <div ref={rootRef}>
      <div
        ref={clipRef}
        id={contentId}
        onFocusCapture={handleContentFocusCapture}
        className={cn(
          "relative",
          isFolded && "max-h-message-fold-height overflow-hidden",
        )}
      >
        <div ref={innerRef} className="space-y-md">
          {children}
        </div>
        {isFolded ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3xl bg-gradient-to-t from-surface-muted via-surface-muted/85 to-transparent"
          />
        ) : null}
      </div>
      {canFold ? (
        <div lang={locale} dir={LOCALE_DIRECTIONS[locale]} className="pt-sm">
          <button
            ref={buttonRef}
            type="button"
            aria-expanded={isExpanded}
            aria-controls={contentId}
            onClick={handleToggle}
            className="-ms-sm inline-flex cursor-pointer items-center gap-xs rounded-md px-sm py-xs font-label text-label leading-label font-medium text-on-surface-muted transition-colors duration-150 hover:bg-accent/50 hover:text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
          >
            <span>
              {isExpanded ? copy.showLessLabel : copy.showFullMessageLabel}
            </span>
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "size-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none",
                isExpanded && "rotate-180",
              )}
            />
          </button>
        </div>
      ) : null}
    </div>
  );
};
