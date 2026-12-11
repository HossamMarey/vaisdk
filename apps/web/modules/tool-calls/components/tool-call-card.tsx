"use client";

import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  CircleSlash,
  Search,
} from "lucide-react";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useReducedMotion,
} from "motion/react";
import { useId, useSyncExternalStore } from "react";

import { TOOL_CALLS_COPY } from "@sahm/i18n";

import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { SAFE_SOURCE_URL } from "../constants/source.const";
import type { SourceLink, ToolCallStatus } from "../types/tool-call.types";
import {
  extractSourceHost,
  formatSearchedSources,
} from "../utils/format-source-count.util";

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
const SHIMMER_DURATION_S = 1.6;
const EXPAND_DURATION_S = 0.18;
const EXPAND_EASE = [0.22, 1, 0.36, 1] as const;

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

const getStatusLabel = (status: ToolCallStatus, locale: Locale): string => {
  const copy = TOOL_CALLS_COPY[locale];

  switch (status) {
    case "pending":
      return copy.pendingLabel;
    case "done":
      return copy.doneLabel;
    case "error":
      return copy.errorLabel;
    case "stopped":
      return copy.stoppedLabel;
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
  const listId = useId();
  const shouldReduceMotion = usePrefersReducedMotion();

  const isPending = status === "pending";
  const isDone = status === "done";
  const isError = status === "error";
  const isRtl = locale === "ar";
  const copy = TOOL_CALLS_COPY[locale];
  const cardSources = sources ?? [];
  const canOpen = isDone && cardSources.length > 0;
  const expandTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: EXPAND_DURATION_S, ease: EXPAND_EASE };

  if (canOpen) {
    return (
      <MotionConfig reducedMotion="user">
        <div
          lang={locale}
          dir={LOCALE_DIRECTIONS[locale]}
          className="rounded-md border border-border bg-surface-muted text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          <button
            id={triggerId}
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? listId : undefined}
            onClick={onToggle}
            className="flex w-full cursor-pointer items-center gap-sm rounded-md px-md py-sm text-start transition-colors duration-150 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none motion-reduce:transition-none"
          >
            <CheckCircle2
              aria-hidden="true"
              className="size-4 shrink-0 text-success"
            />
            <span className="min-w-0 truncate font-label text-label leading-label font-medium tabular-nums text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
              {formatSearchedSources(cardSources.length, locale)}
            </span>
            <motion.span
              aria-hidden="true"
              className="ms-auto inline-flex shrink-0 text-on-surface-muted"
              animate={{ rotate: isOpen ? 180 : 0 }}
              transition={expandTransition}
            >
              <ChevronDown className="size-4" />
            </motion.span>
          </button>

          <AnimatePresence initial={false}>
            {isOpen ? (
              <motion.div
                id={listId}
                initial={shouldReduceMotion ? false : { height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { height: 0, opacity: 0 }
                }
                transition={expandTransition}
                className="overflow-hidden"
              >
                <ul
                  aria-labelledby={triggerId}
                  className="divide-y divide-border border-t border-border"
                >
                  {cardSources.map((source) => {
                    const isSafeUrl = SAFE_SOURCE_URL.test(source.url);
                    const content = (
                      <>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-label text-label leading-label font-medium text-on-surface group-hover:text-primary rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
                            <bdi>{source.title}</bdi>
                          </span>
                          <span className="block truncate font-body-sm text-body-sm leading-body-sm text-on-surface-muted">
                            <bdi>{extractSourceHost(source.url)}</bdi>
                          </span>
                        </span>
                        {isSafeUrl ? (
                          <ArrowUpRight
                            aria-hidden="true"
                            className="size-3.5 shrink-0 text-on-surface-muted transition-colors duration-150 group-hover:text-primary rtl:-scale-x-100 motion-reduce:transition-none"
                          />
                        ) : null}
                      </>
                    );

                    return (
                      <li key={source.id} className="min-w-0">
                        {isSafeUrl ? (
                          <a
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center gap-sm px-md py-sm transition-colors duration-150 hover:bg-surface-elevated focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none"
                          >
                            {content}
                          </a>
                        ) : (
                          <div className="flex items-center gap-sm px-md py-sm">
                            {content}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      </MotionConfig>
    );
  }

  const label = getStatusLabel(status, locale);

  return (
    <div
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      aria-busy={isPending || undefined}
      className={cn(
        "relative overflow-hidden rounded-md border bg-surface-muted px-md py-sm text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
        isError ? "border-danger/40" : "border-border",
      )}
    >
      {isPending && !shouldReduceMotion ? (
        <motion.span
          aria-hidden="true"
          data-tool-call-shimmer=""
          className="pointer-events-none absolute inset-y-0 start-0 w-1/2 bg-linear-to-r from-transparent via-surface-elevated/70 to-transparent motion-reduce:hidden"
          initial={{ x: isRtl ? "100%" : "-100%" }}
          animate={{ x: isRtl ? "-200%" : "200%" }}
          transition={{
            duration: SHIMMER_DURATION_S,
            repeat: Number.POSITIVE_INFINITY,
            ease: "linear",
          }}
        />
      ) : null}

      <div className="relative flex items-center gap-sm">
        {isPending ? (
          <Search aria-hidden="true" className="size-4 shrink-0 text-primary" />
        ) : isDone ? (
          <CheckCircle2
            aria-hidden="true"
            className="size-4 shrink-0 text-success"
          />
        ) : isError ? (
          <AlertCircle
            aria-hidden="true"
            className="size-4 shrink-0 text-danger"
          />
        ) : (
          <CircleSlash
            aria-hidden="true"
            className="size-4 shrink-0 text-on-surface-muted"
          />
        )}

        {isPending && query ? (
          <span className="flex min-w-0 font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
            <span className="shrink-0 whitespace-pre">
              {copy.pendingQueryPrefix}{" "}
            </span>
            {/* As below: a long query loses its end, not its start. */}
            <bdi className="min-w-0 truncate">{query}…</bdi>
          </span>
        ) : (
          <>
            <span className="shrink-0 font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
              {label}
            </span>

            {!isDone && query ? (
              // The truncating box takes the query's own direction, so a long one
              // loses its end, not its start.
              <bdi className="min-w-0 truncate text-on-surface-muted">
                {query}
              </bdi>
            ) : null}
          </>
        )}
      </div>

      {/* Never the stream's own error text: that is technical detail. */}
      {isError ? (
        <p className="mt-xs text-danger">{copy.errorMessage}</p>
      ) : null}
    </div>
  );
};
