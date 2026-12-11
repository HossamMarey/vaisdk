import { ChevronDown } from "lucide-react";
import type { ComponentProps } from "react";

import { Button } from "@/common/components/ui/button";
import { cn } from "@/common/utils/cn.util";

type PickerTriggerProps = Omit<
  ComponentProps<typeof Button>,
  "variant" | "size"
>;

/** The pill that opens a picker by the composer, with its chevron. */
export const PickerTrigger = ({
  className,
  children,
  ...props
}: PickerTriggerProps) => (
  <Button
    type="button"
    variant="outline"
    size="sm"
    className={cn(
      "h-8 cursor-pointer gap-xs rounded-full border-border bg-surface px-sm text-xs font-medium text-on-surface hover:bg-surface-muted focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-elevated aria-expanded:border-primary aria-expanded:bg-accent aria-expanded:text-on-accent sm:px-md motion-reduce:transition-none",
      className,
    )}
    {...props}
  >
    {children}
    <ChevronDown
      className="size-md shrink-0 text-on-surface-muted"
      aria-hidden="true"
    />
  </Button>
);
