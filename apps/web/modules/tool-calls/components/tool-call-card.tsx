"use client";

import { useTranslations } from "next-intl";
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  CircleSlash,
  Search,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useId, useSyncExternalStore } from "react";

import { motionTokens } from "@sahm/brand/motion";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@/common/components/ui/item";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/common/components/ui/trace";
import { useDocumentHidden } from "@/common/hooks/use-document-hidden";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { SAFE_SOURCE_URL } from "../constants/source.const";
import type { SourceLink, ToolCallStatus } from "../types/tool-call.types";
import { extractSourceHost } from "../utils/extract-source-host.util";

interface ToolCallCardProps {
  status: ToolCallStatus;
  locale: Locale;
  query?: string;
  sources?: readonly SourceLink[];
  /** Whether its Sources are showing. The caller remembers it. */
  isOpen: boolean;
  onToggle: () => void;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const subscribeReducedMotion = (onChange: () => void) => {
  if (
    typeof window === "undefined" ||
    typeof window.matchMedia !== "function"
  ) {
    return () => {};
  }
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener("change", onChange);

  return () => media.removeEventListener("change", onChange);
};

const getReducedMotionSnapshot = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia(REDUCED_MOTION_QUERY).matches;

const getReducedMotionServerSnapshot = () => false;

const usePrefersReducedMotion = (): boolean => {
  const isMotionReduced = useReducedMotion();
  const isMediaReduced = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getReducedMotionServerSnapshot,
  );

  return Boolean(isMotionReduced || isMediaReduced);
};

type ToolCallsTranslator = ReturnType<typeof useTranslations<"toolCalls">>;

const getStatusLabel = (
  status: ToolCallStatus,
  t: ToolCallsTranslator,
): string => {
  switch (status) {
    case "pending":
      return t("pendingLabel");
    case "done":
      return t("doneLabel");
    case "error":
      return t("errorLabel");
    case "stopped":
      return t("stoppedLabel");
  }
};

export const ToolCallCard = ({
  status,
  locale,
  query,
  sources,
  isOpen,
  onToggle,
}: ToolCallCardProps) => {
  const triggerId = useId();
  const shouldReduceMotion = usePrefersReducedMotion();
  // A loop rests while the tab is hidden.
  const isTabHidden = useDocumentHidden();

  const isPending = status === "pending";
  const isDone = status === "done";
  const isError = status === "error";
  const isRtl = locale === "ar";
  const t = useTranslations("toolCalls");
  const cardSources = sources ?? [];
  const canOpen = isDone && cardSources.length > 0;

  if (canOpen) {
    return (
      <Trace lang={locale} dir={LOCALE_DIRECTIONS[locale]} className="gap-0">
        <TraceCollapsible
          open={isOpen}
          onOpenChange={() => onToggle()}
          className="rounded-md border border-border bg-surface-muted text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          <TraceCollapsibleTrigger
            id={triggerId}
            className="w-full justify-between gap-sm rounded-md px-md py-sm text-start hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface pointer-coarse:min-h-touch-target"
          >
            <TraceLine className="min-w-0 flex-1 gap-sm text-on-surface">
              <TraceIcon className="text-success">
                <CheckCircle2 />
              </TraceIcon>
              <TraceTitle className="font-label text-label leading-label font-medium tabular-nums text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
                {t("searchedSources", { count: cardSources.length })}
              </TraceTitle>
            </TraceLine>
          </TraceCollapsibleTrigger>

          <TraceCollapsibleContent className="m-0 border-s-0 border-t border-border p-0">
            <ItemGroup asChild className="gap-0 divide-y divide-border">
              <ul aria-labelledby={triggerId}>
                {cardSources.map((source) => {
                  const isSafeUrl = SAFE_SOURCE_URL.test(source.url);
                  const content = (
                    <>
                      <ItemContent className="min-w-0 gap-0">
                        <ItemTitle className="block w-full truncate font-label text-label leading-label font-medium text-on-surface group-hover/item:text-primary rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
                          <bdi>{source.title}</bdi>
                        </ItemTitle>
                        <ItemDescription className="line-clamp-1 truncate font-body-sm text-body-sm leading-body-sm text-on-surface-muted">
                          <bdi>{extractSourceHost(source.url)}</bdi>
                        </ItemDescription>
                      </ItemContent>
                      {isSafeUrl ? (
                        <ItemActions className="shrink-0">
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-on-surface-muted transition-colors duration-micro group-hover/item:text-primary motion-reduce:transition-none rtl:-scale-x-100"
                          />
                        </ItemActions>
                      ) : null}
                    </>
                  );

                  return (
                    <li key={source.id} className="min-w-0">
                      {isSafeUrl ? (
                        <Item
                          asChild
                          size="xs"
                          className="flex-nowrap gap-sm rounded-none border-0 px-md py-sm hover:bg-surface-elevated focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset motion-reduce:transition-none"
                        >
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            {content}
                          </a>
                        </Item>
                      ) : (
                        <Item
                          size="xs"
                          className="flex-nowrap gap-sm rounded-none border-0 px-md py-sm"
                        >
                          {content}
                        </Item>
                      )}
                    </li>
                  );
                })}
              </ul>
            </ItemGroup>
          </TraceCollapsibleContent>
        </TraceCollapsible>
      </Trace>
    );
  }

  const label = getStatusLabel(status, t);

  return (
    <Trace
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      aria-busy={isPending || undefined}
      className={cn(
        "relative gap-xs overflow-hidden rounded-md border bg-surface-muted px-md py-sm text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
        isError ? "border-danger/40" : "border-border",
      )}
    >
      {isPending && !shouldReduceMotion && !isTabHidden ? (
        <motion.span
          aria-hidden="true"
          data-tool-call-shimmer=""
          className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-linear-to-r from-transparent via-surface-elevated/70 to-transparent motion-reduce:hidden"
          initial={{ x: isRtl ? "100%" : "-100%" }}
          animate={{ x: isRtl ? "-200%" : "200%" }}
          transition={{
            duration: motionTokens.durations.loop,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
        />
      ) : null}

      <TraceLine
        {...(isError ? { status: "error" as const } : {})}
        className="relative w-full gap-sm text-on-surface"
      >
        <TraceIcon
          className={
            isPending
              ? "text-primary"
              : isDone
                ? "text-success"
                : isError
                  ? "text-danger"
                  : "text-on-surface-muted"
          }
        >
          {isPending ? (
            <Search />
          ) : isDone ? (
            <CheckCircle2 />
          ) : isError ? (
            <AlertCircle />
          ) : (
            <CircleSlash />
          )}
        </TraceIcon>

        {isPending && query ? (
          <TraceTitle className="flex min-w-0 font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
            <span className="shrink-0 whitespace-pre">
              {t("pendingQueryPrefix")}{" "}
            </span>
            {/* As below: a long query loses its end, not its start. */}
            <bdi className="min-w-0 truncate">{query}…</bdi>
          </TraceTitle>
        ) : (
          <>
            <TraceTitle className="shrink-0 font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
              {label}
            </TraceTitle>

            {!isDone && query ? (
              // The truncating box takes the query's own direction, so a long one
              // loses its end, not its start.
              <bdi className="min-w-0 truncate text-on-surface-muted">
                {query}
              </bdi>
            ) : null}
          </>
        )}
      </TraceLine>

      {/* Never the stream's own error text: that is technical detail. */}
      {isError ? <p className="text-danger">{t("errorMessage")}</p> : null}
    </Trace>
  );
};
