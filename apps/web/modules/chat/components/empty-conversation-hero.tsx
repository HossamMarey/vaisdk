import type { Locale } from "@/config/locales.const";
import {
  MascotSlot,
  type MascotSignals,
  type MascotStage,
} from "@/modules/mascot";

import { StarterSuggestions } from "./starter-suggestions";

interface EmptyConversationHeroProps {
  locale: Locale;
  title: string;
  subtitle: string;
  suggestionsLabel: string;
  mascot: MascotSignals;
  /** Where the Mascot stands while the hero shows. */
  mascotStage: MascotStage;
  /** When false, the greeting and Starter suggestions render without the Mascot. */
  isMascotEnabled: boolean;
  /** True on initial load; false when returning from a Conversation via flight. */
  isInitialHero: boolean;
  onSelectSuggestion: (prompt: string) => void;
}

/**
 * The empty Conversation's hero: the Mascot large in the centre above the
 * greeting, followed by the six Starter suggestions revealing from
 * inline-start. First frame is complete without JS.
 */
export const EmptyConversationHero = ({
  locale,
  title,
  subtitle,
  suggestionsLabel,
  mascot,
  mascotStage,
  isMascotEnabled,
  isInitialHero,
  onSelectSuggestion,
}: EmptyConversationHeroProps) => (
  <div
    data-empty-hero=""
    className="my-auto flex w-full flex-col items-center gap-xl py-xl sm:py-2xl"
  >
    <div className="flex max-w-xl flex-col items-center gap-md text-center">
      {isMascotEnabled ? (
        <MascotSlot
          stage={mascotStage}
          placement="hero"
          signals={mascot}
          data-hero-mascot-slot=""
          data-hero-mascot-enter={isInitialHero ? "" : undefined}
          className="flex items-center justify-center"
        />
      ) : null}
      <div data-hero-greeting="" className="flex flex-col items-center gap-sm">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface sm:text-display sm:leading-display sm:tracking-display rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar sm:rtl:text-display-ar sm:rtl:leading-display-ar sm:rtl:tracking-display-ar">
          {title}
        </h2>
        <p className="text-body-md leading-body-md text-on-surface-muted rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar">
          {subtitle}
        </p>
      </div>
    </div>
    <StarterSuggestions
      locale={locale}
      label={suggestionsLabel}
      onSelect={onSelectSuggestion}
    />
  </div>
);
