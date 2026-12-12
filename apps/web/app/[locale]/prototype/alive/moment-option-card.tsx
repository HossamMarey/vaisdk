"use client";

import { RotateCcw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/common/components/ui/button";
import { Separator } from "@/common/components/ui/separator";

import type { OptionMeta } from "./prototype-copy.const";

interface MomentOptionCardProps {
  meta: OptionMeta;
  replayLabel: string;
  stateLabel: string;
  stateValue: string;
  onReplay: () => void;
  extraControls?: ReactNode;
  children: ReactNode;
}

/**
 * Shared frame for each A / B / C option: clear letter label, one-line
 * description, live state readout, Replay button, and isolated stage.
 */
export const MomentOptionCard = ({
  meta,
  replayLabel,
  stateLabel,
  stateValue,
  onReplay,
  extraControls,
  children,
}: MomentOptionCardProps) => {
  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-border bg-surface-elevated">
      <header className="flex items-start justify-between gap-md p-lg pb-md">
        <div className="min-w-0 flex-1 space-y-xs">
          <div className="flex items-center gap-sm">
            <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-accent font-label text-label font-semibold text-on-accent">
              {meta.key}
            </span>
            <h3 className="truncate font-heading-sm text-heading-sm leading-heading-sm font-semibold text-on-surface rtl:font-heading-sm-ar rtl:text-heading-sm-ar rtl:leading-heading-sm-ar">
              {meta.name}
            </h3>
          </div>
          <p className="font-body-sm text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
            {meta.description}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onReplay}
          className="shrink-0 gap-xs rounded-full border-border bg-surface text-on-surface hover:bg-surface-muted motion-reduce:transition-none"
        >
          <RotateCcw className="size-3.5" aria-hidden="true" />
          <span>{replayLabel}</span>
        </Button>
      </header>

      <Separator />

      <div className="flex flex-1 flex-col bg-surface p-lg">{children}</div>

      <Separator />

      <footer className="flex flex-wrap items-center justify-between gap-sm px-lg py-sm">
        <div className="flex min-w-0 items-center gap-xs font-body-sm text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar">
          <span>{stateLabel}:</span>
          <span className="font-medium text-on-surface">{stateValue}</span>
        </div>
        {extraControls ? (
          <div className="flex flex-wrap items-center gap-xs">
            {extraControls}
          </div>
        ) : (
          <code
            dir="ltr"
            className="truncate font-code text-body-sm text-on-surface-muted"
          >
            {meta.tokenSummary}
          </code>
        )}
      </footer>
    </article>
  );
};
