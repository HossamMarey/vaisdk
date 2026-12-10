import type { LucideIcon } from "lucide-react";
import type { ReactNode, Ref } from "react";

import { cn } from "@/common/utils/cn.util";

export type ErrorCardAction = {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  isDisabled?: boolean;
};

interface ErrorCardProps {
  ref?: Ref<HTMLDivElement>;
  /** A warning is something that passes by itself, such as a rate limit. */
  tone?: "danger" | "warning";
  icon: LucideIcon;
  /** Says what happened, never in the failure's own words. */
  message: string;
  /** A second line, such as a countdown. */
  detail?: ReactNode;
  /** What the person can do about it. */
  actions: ErrorCardAction[];
}

/** Shown at the end of the Conversation when an Answer fails. */
export const ErrorCard = ({
  ref,
  tone = "danger",
  icon: Icon,
  message,
  detail,
  actions,
}: ErrorCardProps) => (
  <div
    ref={ref}
    role="alert"
    className={cn(
      "flex flex-wrap items-center justify-between gap-md rounded-md border bg-surface-muted p-md text-body-sm leading-body-sm text-on-surface rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
      tone === "warning" ? "border-warning" : "border-danger",
    )}
  >
    <div className="flex min-w-0 items-center gap-sm">
      <Icon
        className={cn(
          "size-lg shrink-0",
          tone === "warning" ? "text-warning" : "text-danger",
        )}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p>{message}</p>
        {detail}
      </div>
    </div>
    <div className="ms-auto flex flex-wrap justify-end gap-sm empty:hidden">
      {actions.map(({ label, icon: ActionIcon, onClick, isDisabled }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          disabled={isDisabled}
          className="inline-flex min-h-9 items-center gap-sm rounded-md border border-border bg-surface px-md py-xs font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-disabled-bg disabled:text-on-disabled motion-reduce:transition-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          <ActionIcon className="size-lg shrink-0" aria-hidden="true" />
          {label}
        </button>
      ))}
    </div>
  </div>
);
