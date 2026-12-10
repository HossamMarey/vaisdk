import { CircleAlert, RotateCw } from "lucide-react";

interface AnswerErrorProps {
  /** Says the Answer failed, never why: the failure's own words stay hidden. */
  message: string;
  retryLabel: string;
  onRetry: () => void;
}

/** Shown at the end of the Conversation when an Answer fails. */
export const AnswerError = ({
  message,
  retryLabel,
  onRetry,
}: AnswerErrorProps) => (
  <div
    role="alert"
    className="flex flex-wrap items-center justify-between gap-md rounded-md border border-danger bg-surface-muted p-md text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
  >
    <p className="flex min-w-0 items-center gap-sm">
      <CircleAlert
        className="size-lg shrink-0 text-danger"
        aria-hidden="true"
      />
      <span>{message}</span>
    </p>
    <button
      type="button"
      onClick={onRetry}
      className="inline-flex h-9 shrink-0 items-center gap-sm rounded-md border border-border bg-surface px-md font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
    >
      <RotateCw className="size-lg" aria-hidden="true" />
      {retryLabel}
    </button>
  </div>
);
