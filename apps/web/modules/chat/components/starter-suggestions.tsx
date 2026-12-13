import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";

import { STARTER_SUGGESTIONS } from "@sahm/shared";

import { Button } from "@/common/components/ui/button";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

interface StarterSuggestionsProps {
  locale: Locale;
  label: string;
  onSelect: (prompt: string) => void;
}

/**
 * Six ready-made prompts shown in an empty Conversation, with those in the
 * active UI locale first and each prompt rendered in its own language and
 * direction. Each item reveals in order from inline-start.
 */
export const StarterSuggestions = ({
  locale,
  label,
  onSelect,
}: StarterSuggestionsProps) => {
  const ordered = [
    ...STARTER_SUGGESTIONS.filter(
      (suggestion) => suggestion.language === locale,
    ),
    ...STARTER_SUGGESTIONS.filter(
      (suggestion) => suggestion.language !== locale,
    ),
  ];

  return (
    <section aria-label={label} className="w-full">
      <ul className="grid grid-cols-1 gap-sm sm:grid-cols-2">
        {ordered.map((suggestion, index) => (
          <li
            key={suggestion.id}
            data-hero-suggestion=""
            style={{ "--stagger-index": index } as CSSProperties}
            className="min-w-0"
          >
            <Button
              type="button"
              variant="outline"
              lang={suggestion.language}
              dir={LOCALE_DIRECTIONS[suggestion.language]}
              onClick={() => onSelect(suggestion.prompt)}
              className="group h-full w-full items-start justify-between gap-sm rounded-lg border-border bg-surface-elevated px-lg py-md text-start font-body-sm text-body-sm leading-body-sm font-normal tracking-body-sm whitespace-normal text-on-surface hover:border-primary/40 hover:bg-surface-muted active:bg-accent/50 dark:bg-surface-elevated dark:hover:bg-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar rtl:tracking-body-sm-ar motion-reduce:transition-none"
            >
              <span className="min-w-0 flex-1">{suggestion.prompt}</span>
              <ArrowUpRight
                className="mt-xs size-lg shrink-0 text-on-surface-muted transition-colors duration-micro group-hover:text-primary rtl:-scale-x-100 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
