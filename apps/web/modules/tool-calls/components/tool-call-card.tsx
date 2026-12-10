import { AlertCircle, CheckCircle2, CircleSlash, Loader2 } from "lucide-react";

import { TOOL_CALLS_COPY } from "@sahm/i18n";

import { cn } from "@/common/utils/cn.util";
import type { Locale } from "@/config/locales.const";

import type { ToolCallStatus } from "../types/tool-call.types";
import { formatSourceCount } from "../utils/format-source-count.util";

interface ToolCallCardProps {
  status: ToolCallStatus;
  locale: Locale;
  query?: string;
  sourceCount?: number;
}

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
  sourceCount,
}: ToolCallCardProps) => {
  const isPending = status === "pending";
  const isDone = status === "done";
  const isError = status === "error";
  const label = getStatusLabel(status, locale);
  const hasSourceCount = isDone && sourceCount !== undefined && sourceCount > 0;

  return (
    <div
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-busy={isPending || undefined}
      className={cn(
        "rounded-md border bg-surface-muted px-md py-sm text-start font-body-sm text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
        isError ? "border-danger/40" : "border-border",
      )}
    >
      <div className="flex items-center gap-sm">
        {isPending ? (
          <Loader2
            aria-hidden="true"
            className="size-4 shrink-0 animate-spin text-primary motion-reduce:animate-none"
          />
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

        <span className="shrink-0 font-label text-label leading-label font-medium text-on-surface rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
          {label}
        </span>

        {query ? (
          // The truncating box takes the query's own direction, so a long one
          // loses its end, not its start.
          <bdi className="min-w-0 truncate text-on-surface-muted">{query}</bdi>
        ) : null}

        {hasSourceCount ? (
          <span className="ms-auto shrink-0 tabular-nums text-on-surface-muted">
            {formatSourceCount(sourceCount, locale)}
          </span>
        ) : null}
      </div>

      {/* Never the stream's own error text: that is technical detail. */}
      {isError ? (
        <p className="mt-xs text-danger">
          {TOOL_CALLS_COPY[locale].errorMessage}
        </p>
      ) : null}
    </div>
  );
};
