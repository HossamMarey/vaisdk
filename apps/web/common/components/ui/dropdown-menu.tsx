"use client";

import { Check } from "lucide-react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { tokens } from "@sahm/brand/tokens";

import { cn } from "@/common/utils/cn.util";

// shadcn's DropdownMenu, cut down to what Sahm uses, in the `popover-menu` Brand tokens.
const DropdownMenu = DropdownMenuPrimitive.Root;

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;

const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

function DropdownMenuContent({
  className,
  sideOffset = tokens.spacing.sm,
  // Keeps the menu off the edge of a narrow screen.
  collisionPadding = tokens.spacing.sm,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Content>) {
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        data-slot="dropdown-menu-content"
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-50 w-popover-width overflow-hidden rounded-lg border border-border bg-surface-elevated p-sm text-body-sm leading-body-sm text-on-surface shadow-md outline-none rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar",
          className,
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
}

function DropdownMenuLabel({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Label>) {
  return (
    <DropdownMenuPrimitive.Label
      data-slot="dropdown-menu-label"
      className={cn(
        "px-sm py-xs font-label text-label leading-label font-medium text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar",
        className,
      )}
      {...props}
    />
  );
}

function DropdownMenuItem({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Item>) {
  return (
    <DropdownMenuPrimitive.Item
      data-slot="dropdown-menu-item"
      className={cn(
        "relative flex cursor-pointer items-center gap-sm rounded-md px-sm py-sm text-start text-body-sm leading-body-sm text-on-surface transition-colors duration-150 outline-none select-none focus:bg-surface-muted focus:text-on-surface data-[disabled]:pointer-events-none data-[disabled]:opacity-50 rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar motion-reduce:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function DropdownMenuRadioItem({
  className,
  children,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.RadioItem>) {
  return (
    <DropdownMenuPrimitive.RadioItem
      data-slot="dropdown-menu-radio-item"
      className={cn(
        "relative flex cursor-pointer items-center justify-between gap-sm rounded-md px-sm py-sm text-start text-body-sm leading-body-sm text-on-surface transition-colors duration-150 outline-none select-none focus:bg-surface-muted focus:text-on-surface data-[state=checked]:bg-accent data-[state=checked]:font-medium data-[state=checked]:text-on-accent data-[state=checked]:focus:bg-accent data-[state=checked]:focus:text-on-accent data-[disabled]:pointer-events-none data-[disabled]:opacity-50 rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar motion-reduce:transition-none",
        className,
      )}
      {...props}
    >
      <span className="min-w-0 flex-1 truncate">{children}</span>
      <span className="flex size-lg shrink-0 items-center justify-center">
        <DropdownMenuPrimitive.ItemIndicator>
          <Check className="size-md" aria-hidden="true" />
        </DropdownMenuPrimitive.ItemIndicator>
      </span>
    </DropdownMenuPrimitive.RadioItem>
  );
}

function DropdownMenuSeparator({
  className,
  ...props
}: ComponentProps<typeof DropdownMenuPrimitive.Separator>) {
  return (
    <DropdownMenuPrimitive.Separator
      data-slot="dropdown-menu-separator"
      className={cn("-mx-sm my-xs h-px bg-border", className)}
      {...props}
    />
  );
}

export {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
};
