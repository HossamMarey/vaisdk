"use client";

import { ChevronDown, ChevronUp, Search, X } from "lucide-react";
import { type KeyboardEvent, useEffect, useRef } from "react";
import { useStore } from "zustand";

import { CHAT_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import type { Find } from "../services/find.service";
import { getTextLang } from "../utils/get-text-lang.util";
import { isImeKey } from "../utils/is-ime-key.util";

interface FindBarProps {
  find: Find;
  locale: Locale;
}

const BUTTON_CLASS =
  "rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface pointer-coarse:min-h-touch-target pointer-coarse:min-w-touch-target motion-reduce:transition-none";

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
        <div className="flex min-w-0 flex-1 items-center gap-sm rounded-md border border-border bg-surface px-sm focus-within:border-primary focus-within:ring-3 focus-within:ring-accent">
          <Search
            className="size-lg shrink-0 text-on-surface-muted"
            aria-hidden="true"
          />
          <input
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
            className="h-9 w-full min-w-0 bg-transparent text-body-md leading-body-md text-on-surface outline-none placeholder:text-on-surface-muted pointer-coarse:h-touch-target rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar"
          />
          {/* Always there, so that the count is read out as it changes. */}
          <p
            role="status"
            aria-atomic="true"
            className="shrink-0 font-label text-label leading-label text-on-surface-muted tabular-nums empty:hidden rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
          >
            {count}
          </p>
        </div>
        <Button
          variant="ghost"
          size="icon-lg"
          type="button"
          aria-label={copy.findPreviousLabel}
          title={copy.findPreviousLabel}
          disabled={matchCount === 0}
          onClick={() => find.step(-1)}
          className={BUTTON_CLASS}
        >
          <ChevronUp className="size-lg" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          type="button"
          aria-label={copy.findNextLabel}
          title={copy.findNextLabel}
          disabled={matchCount === 0}
          onClick={() => find.step(1)}
          className={BUTTON_CLASS}
        >
          <ChevronDown className="size-lg" aria-hidden="true" />
        </Button>
        <Button
          variant="ghost"
          size="icon-lg"
          type="button"
          aria-label={copy.findCloseLabel}
          title={copy.findCloseLabel}
          onClick={find.close}
          className={BUTTON_CLASS}
        >
          <X className="size-lg" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
};
