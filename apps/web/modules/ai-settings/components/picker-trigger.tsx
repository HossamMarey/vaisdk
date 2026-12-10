import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/common/utils/cn.util";

type PickerTriggerProps = ComponentProps<"button">;

/** The pill that opens a picker by the composer, with its chevron. */
export const PickerTrigger = ({
  className,
  children,
  ...props
}: PickerTriggerProps) => (
  <button
    type="button"
    className={cn(
      "inline-flex h-8 cursor-pointer items-center gap-xs rounded-full border border-border bg-surface px-sm font-label text-label leading-label font-medium text-on-surface transition-colors duration-150 hover:bg-surface-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated focus-visible:outline-none aria-expanded:border-primary aria-expanded:bg-accent aria-expanded:text-on-accent sm:px-md pointer-coarse:min-h-touch-target pointer-coarse:min-w-touch-target rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar motion-reduce:transition-none",
      className,
    )}
    {...props}
  >
    {children}
    <ChevronDown
      className="size-md shrink-0 text-on-surface-muted"
      aria-hidden="true"
    />
  </button>
);
