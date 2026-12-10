"use client";

import { ArrowUpRight } from "lucide-react";
import { HoverCard as HoverCardPrimitive } from "radix-ui";
import { useContext, useEffect, useState } from "react";

import { tokens } from "@sahm/brand/tokens";
import { TOOL_CALLS_COPY } from "@sahm/i18n";
import type { CitationElementProps } from "@sahm/markdown/react";

import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import { SourcesContext } from "../store/sources-context";
import { extractSourceHost } from "../utils/format-source-count.util";

const SAFE_SOURCE_URL = /^(?:https?|mailto):/i;

const OPEN_DELAY_MS = 150;
const CLOSE_DELAY_MS = 150;

/**
 * Inline numbered Citation chip for one Source in an Answer.
 * Markers with no matching Source stay plain text.
 */
export const SourceChip = ({
  "data-citation": citation,
  children,
}: CitationElementProps) => {
  const context = useContext(SourcesContext);
  const [isOpen, setIsOpen] = useState(false);

  const number = Number(citation);
  const source =
    context && Number.isInteger(number) && number >= 1
      ? context.sources[number - 1]
      : undefined;

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  if (!context || !source || !SAFE_SOURCE_URL.test(source.url)) {
    return <>{children}</>;
  }

  const label = TOOL_CALLS_COPY[context.locale].citationLabel
    .replace("{number}", String(number))
    .replace("{title}", source.title);
  const host = extractSourceHost(source.url);

  return (
    <bdi className="ms-xs inline-block align-baseline">
      <HoverCardPrimitive.Root
        open={isOpen}
        onOpenChange={setIsOpen}
        openDelay={OPEN_DELAY_MS}
        closeDelay={CLOSE_DELAY_MS}
      >
        <HoverCardPrimitive.Trigger asChild>
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            // Focus and blur act at once; the delays are for the pointer.
            // preventDefault stops Radix also starting its timers, whose late
            // open would bring back a card that Escape had just closed.
            onFocus={(event) => {
              event.preventDefault();
              setIsOpen(true);
            }}
            onBlur={(event) => {
              event.preventDefault();
              setIsOpen(false);
            }}
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-citation px-xs font-label text-label leading-label font-medium tabular-nums text-on-citation no-underline transition-colors duration-150 hover:bg-accent hover:text-on-accent focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none"
          >
            {number}
          </a>
        </HoverCardPrimitive.Trigger>
        <HoverCardPrimitive.Portal>
          <HoverCardPrimitive.Content
            side="top"
            align="center"
            sideOffset={tokens.spacing.sm}
            collisionPadding={tokens.spacing.sm}
            lang={context.locale}
            dir={LOCALE_DIRECTIONS[context.locale]}
            className="z-50 w-popover-width rounded-lg border border-border bg-surface-elevated p-md text-start shadow-md outline-none"
          >
            <div className="flex items-center justify-between gap-sm">
              <span className="inline-flex min-w-0 items-center gap-xs">
                <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-citation font-label text-label leading-label font-medium tabular-nums text-on-citation">
                  <bdi>{number}</bdi>
                </span>
                <span className="truncate font-body-sm text-body-sm leading-body-sm text-on-surface-muted">
                  <bdi>{host}</bdi>
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-on-surface-muted rtl:-scale-x-100"
              />
            </div>
            <p
              dir="auto"
              className="mt-xs font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
            >
              <bdi>{source.title}</bdi>
            </p>
            {source.snippet ? (
              <p
                dir="auto"
                className="mt-xs line-clamp-3 font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
              >
                {source.snippet}
              </p>
            ) : null}
          </HoverCardPrimitive.Content>
        </HoverCardPrimitive.Portal>
      </HoverCardPrimitive.Root>
    </bdi>
  );
};
