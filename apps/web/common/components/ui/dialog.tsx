"use client";

import { X } from "lucide-react";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/common/utils/cn.util";

import { Button } from "./button";

// shadcn's Dialog, cut down to what Sahm uses, in the `sheet` Brand tokens.
const Dialog = DialogPrimitive.Root;

const DialogTrigger = DialogPrimitive.Trigger;

type DialogContentProps = ComponentProps<typeof DialogPrimitive.Content> & {
  /** Names the close button for screen readers. */
  closeLabel: string;
};

function DialogContent({
  className,
  children,
  closeLabel,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-on-surface/40 dark:bg-surface/70" />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed inset-x-lg top-1/2 z-50 mx-auto flex max-h-5/6 max-w-message-max-width -translate-y-1/2 flex-col gap-md overflow-y-auto rounded-xl border border-border bg-surface-elevated p-xl text-body-md leading-body-md text-on-surface shadow-lg rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            aria-label={closeLabel}
            className="absolute end-md top-md rounded-md text-on-surface-muted"
          >
            <X className="size-lg" aria-hidden="true" />
          </Button>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn(
        "pe-2xl font-display text-heading-md leading-heading-md font-semibold rtl:font-display-ar rtl:text-heading-md-ar rtl:leading-heading-md-ar",
        className,
      )}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn(
        "text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
        className,
      )}
      {...props}
    />
  );
}

export { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger };
