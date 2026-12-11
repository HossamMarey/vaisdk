"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef } from "react";
import { useStore } from "zustand";

import { CHAT_COPY } from "@sahm/i18n";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { Button } from "@/common/components/ui/button";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/common/components/ui/input-group";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { FIELD_FRAME_FOCUS_CLASS } from "../constants/field-frame.const";
import type { Find } from "../services/find.service";
import { getTextLang } from "../utils/get-text-lang.util";
import { isImeKey } from "../utils/is-ime-key.util";

interface FindBarProps {
  find: Find;
  locale: Locale;
}

const BOX_CLASS = cn(
  "h-auto flex-1 rounded-md border-border bg-surface motion-reduce:transition-none dark:bg-surface",
  "has-[>[data-align=inline-end]]:[&>input]:pe-sm has-[>[data-align=inline-start]]:[&>input]:ps-sm",
  FIELD_FRAME_FOCUS_CLASS,
);

const BUTTON_CLASS =
  "rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none";

/** The bar that finds text in the Conversation, while it's open. */
export const FindBar = ({ find, locale }: FindBarProps) => {
  const isOpen = useStore(find.store, (state) => state.isOpen);
  const query = useStore(find.store, (state) => state.query);
  const matchCount = useStore(find.store, (state) => state.matchCount);
  const currentIndex = useStore(find.store, (state) => state.currentIndex);
  const focusRequests = useStore(find.store, (state) => state.focusRequests);
  const inputRef = useRef<HTMLInputElement>(null);
  const copy = CHAT_COPY[locale];

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [isOpen, focusRequests]);

  if (!isOpen) {
    return null;
  }
  const count =
    currentIndex === undefined
      ? query.trim() === ""
        ? ""
        : copy.findNoMatchesLabel
      : copy.findCountLabel
          .replace("{current}", String(currentIndex + 1))
          .replace("{total}", String(matchCount));

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !isImeKey(event.nativeEvent)) {
      event.preventDefault();
      find.step(event.shiftKey ? -1 : 1);
    }
  };

  return (
    <div
      role="search"
      aria-label={copy.findLabel}
      className="shrink-0 border-b border-border bg-surface-elevated px-lg py-sm sm:px-xl"
    >
      <div className="mx-auto flex w-full max-w-message-max-width items-center gap-xs">
        <InputGroup className={BOX_CLASS}>
          <InputGroupAddon>
            <Search className="size-lg" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            spellCheck={false}
            dir={query ? "auto" : LOCALE_DIRECTIONS[locale]}
            lang={query ? getTextLang(query) : locale}
            aria-label={copy.findLabel}
            placeholder={copy.findPlaceholder}
            value={query}
            onChange={(event) => find.setQuery(event.target.value)}
            onKeyDown={handleKeyDown}
            className="h-9 text-on-surface placeholder:text-on-surface-muted md:text-base pointer-coarse:h-touch-target rtl:font-body-md-ar"
          />
          <InputGroupAddon align="inline-end" className="font-normal">
            {/* Always there, so that the count is read out as it changes. */}
            <p
              role="status"
              aria-atomic="true"
              className="shrink-0 font-label text-label leading-label text-on-surface-muted tabular-nums empty:hidden rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
            >
              {count}
            </p>
          </InputGroupAddon>
        </InputGroup>
        <IconTooltip label={copy.findPreviousLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.findPreviousLabel}
            disabled={matchCount === 0}
            onClick={() => find.step(-1)}
            className={BUTTON_CLASS}
          >
            <ChevronUp className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={copy.findNextLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.findNextLabel}
            disabled={matchCount === 0}
            onClick={() => find.step(1)}
            className={BUTTON_CLASS}
          >
            <ChevronDown className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={copy.findCloseLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={copy.findCloseLabel}
            onClick={find.close}
            className={BUTTON_CLASS}
          >
            <X className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
      </div>
    </div>
  );
};
