"use client";

import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { useContext, useEffect, useState } from "react";

import { tokens } from "@sahm/brand/tokens";
import type { CitationElementProps } from "@sahm/markdown/react";
import { detectDir, getDirLang } from "@sahm/shared";

import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/common/components/ui/hover-card";
import { LOCALE_DIRECTIONS } from "@/config/locales.const";

import { SourcesContext } from "../store/sources-context";
import { findCitedSource } from "../utils/find-cited-source.util";
import { extractSourceHost } from "../utils/extract-source-host.util";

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
  const t = useTranslations("toolCalls");
  const [isOpen, setIsOpen] = useState(false);

  const number = Number(citation);
  const source = context ? findCitedSource(context.sources, number) : undefined;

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

  if (!context || !source) {
    return <>{children}</>;
  }

  const label = t("citationLabel", { number, title: source.title });
  const host = extractSourceHost(source.url);
  const uiDir = LOCALE_DIRECTIONS[context.locale];
  const titleDir = detectDir(source.title, uiDir);
  const snippetDir = detectDir(source.snippet ?? "", uiDir);

  return (
    // Find leaves Citations out.
    <bdi data-find-skip="" className="ms-xs inline-block align-baseline">
      <HoverCard
        open={isOpen}
        onOpenChange={setIsOpen}
        openDelay={OPEN_DELAY_MS}
        closeDelay={CLOSE_DELAY_MS}
      >
        <HoverCardTrigger asChild>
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
            className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-citation px-xs font-label text-label leading-label font-medium tabular-nums text-on-citation no-underline transition-colors duration-micro hover:bg-accent hover:text-on-accent focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none"
          >
            {number}
          </a>
        </HoverCardTrigger>
        <HoverCardContent
          side="top"
          align="center"
          sideOffset={tokens.spacing.sm}
          collisionPadding={tokens.spacing.sm}
          lang={context.locale}
          dir={LOCALE_DIRECTIONS[context.locale]}
          className="w-popover-width border border-border bg-surface-elevated p-md text-start ring-0"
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
            dir={titleDir}
            lang={getDirLang(titleDir)}
            className="mt-xs font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
          >
            <bdi>{source.title}</bdi>
          </p>
          {source.snippet ? (
            <p
              dir={snippetDir}
              lang={getDirLang(snippetDir)}
              className="mt-xs line-clamp-3 font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
            >
              {source.snippet}
            </p>
          ) : null}
        </HoverCardContent>
      </HoverCard>
    </bdi>
  );
};
