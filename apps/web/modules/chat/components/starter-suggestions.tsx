import { ArrowUpRight } from "lucide-react";

import { STARTER_SUGGESTIONS } from "@sahm/shared";

import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

interface StarterSuggestionsProps {
  locale: Locale;
  label: string;
  onSelect: (prompt: string) => void;
}

/**
 * Six ready-made prompts shown in an empty Conversation, with those in the
 * active UI locale first and each prompt rendered in its own language and
 * direction.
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
    <section aria-label={label} className="pt-lg">
      <ul className="grid grid-cols-1 gap-sm sm:grid-cols-2">
        {ordered.map((suggestion) => (
          <li key={suggestion.id} className="min-w-0">
            <button
              type="button"
              lang={suggestion.language}
              dir={LOCALE_DIRECTIONS[suggestion.language]}
              onClick={() => onSelect(suggestion.prompt)}
              className="group flex h-full w-full cursor-pointer items-start justify-between gap-sm rounded-lg border border-border bg-surface-elevated px-lg py-md text-start font-body-sm text-body-sm leading-body-sm tracking-body-sm text-on-surface transition-colors duration-150 hover:border-primary/40 hover:bg-surface-muted active:bg-accent/50 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface focus-visible:outline-none pointer-coarse:min-h-touch-target rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar rtl:tracking-body-sm-ar motion-reduce:transition-none"
            >
              <span className="min-w-0 flex-1">{suggestion.prompt}</span>
              <ArrowUpRight
                className="mt-xs size-lg shrink-0 text-on-surface-muted transition-colors duration-150 group-hover:text-primary rtl:-scale-x-100 motion-reduce:transition-none"
                aria-hidden="true"
              />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
};
