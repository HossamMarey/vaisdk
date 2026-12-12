"use client";

import { EyeOff, RotateCcw, Sparkles } from "lucide-react";
import { useState } from "react";

import { LanguageSwitcher } from "@/common/components/features/language-switcher";
import { Button } from "@/common/components/ui/button";
import { Separator } from "@/common/components/ui/separator";
import { useLocale } from "@/common/hooks/use-locale";
import { useReducedMotion } from "@/common/hooks/use-reduced-motion";

import { ComposerButtonSection } from "./composer-button-section";
import { HeroMomentSection } from "./hero-moment-section";
import { LocaleSwitchSection } from "./locale-switch-section";
import { MessageCaretSection } from "./message-caret-section";
import { PROTOTYPE_COPY } from "./prototype-copy.const";

import "./prototype-alive.css";

/**
 * Throwaway prototype page (#108) showing three side-by-side options (A, B, C)
 * for each signature moment in spec #100 ("calm but alive").
 */
export const AlivePrototypeScreen = () => {
  const locale = useLocale();
  const isOsReducedMotion = useReducedMotion();
  const [isForcedReducedMotion, setIsForcedReducedMotion] = useState(false);
  const [globalReplayToken, setGlobalReplayToken] = useState(0);

  const isReducedMotion = isOsReducedMotion || isForcedReducedMotion;
  const copy = PROTOTYPE_COPY[locale];

  const handleToggleReducedMotion = () => {
    setIsForcedReducedMotion((isCurrent) => !isCurrent);
  };

  const handleReplayAll = () => {
    setGlobalReplayToken((token) => token + 1);
  };

  const navItems = [
    { href: "#moment-hero", label: copy.nav.hero },
    { href: "#moment-locale", label: copy.nav.locale },
    { href: "#moment-buttons", label: copy.nav.buttons },
    { href: "#moment-messages", label: copy.nav.messages },
  ];

  return (
    <div
      data-reduced-motion={isReducedMotion ? "true" : "false"}
      className="min-h-dvh bg-surface text-on-surface"
    >
      {/* Sticky calm header with Locale Switch, Reduced Motion toggle, and Replay All */}
      <header className="sticky top-0 z-20 border-b border-border bg-surface-elevated/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-md px-lg py-md">
          <div className="flex min-w-0 items-center gap-md">
            <span className="font-heading-sm text-heading-sm font-semibold text-on-surface rtl:font-heading-sm-ar rtl:text-heading-sm-ar">
              {copy.throwawayNote}
            </span>
            <nav
              aria-label={copy.pageTitle}
              className="hidden items-center gap-sm lg:flex"
            >
              {navItems.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  className="rounded-md px-sm py-xs font-label text-label text-on-surface-muted transition-colors duration-micro hover:bg-surface-muted hover:text-on-surface rtl:font-label-ar rtl:text-label-ar motion-reduce:transition-none"
                >
                  {item.label}
                </a>
              ))}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-sm">
            <LanguageSwitcher />

            <Button
              type="button"
              variant={isReducedMotion ? "secondary" : "outline"}
              size="sm"
              disabled={isOsReducedMotion}
              aria-pressed={isReducedMotion}
              onClick={handleToggleReducedMotion}
              className="gap-xs rounded-full motion-reduce:transition-none"
            >
              {isReducedMotion ? (
                <EyeOff className="size-3.5" aria-hidden="true" />
              ) : (
                <Sparkles className="size-3.5" aria-hidden="true" />
              )}
              <span>
                {isOsReducedMotion
                  ? copy.reducedMotionOsActive
                  : isReducedMotion
                    ? copy.reducedMotionOn
                    : copy.reducedMotionOff}
              </span>
            </Button>

            <Button
              type="button"
              size="sm"
              onClick={handleReplayAll}
              className="gap-xs rounded-full hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>{copy.replayAll}</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-3xl px-lg py-2xl">
        <div className="space-y-sm">
          <h1 className="font-display text-display leading-display font-semibold tracking-display text-on-surface rtl:font-display-ar rtl:text-display-ar rtl:leading-display-ar rtl:tracking-display-ar">
            {copy.pageTitle}
          </h1>
          <p className="max-w-message-max-width font-body-lg text-body-lg leading-body-lg text-on-surface-muted rtl:font-body-lg-ar rtl:text-body-lg-ar rtl:leading-body-lg-ar">
            {copy.pageSubtitle}
          </p>
        </div>

        <HeroMomentSection
          locale={locale}
          isReducedMotion={isReducedMotion}
          globalReplayToken={globalReplayToken}
        />

        <Separator />

        <LocaleSwitchSection
          locale={locale}
          isReducedMotion={isReducedMotion}
          globalReplayToken={globalReplayToken}
        />

        <Separator />

        <ComposerButtonSection
          locale={locale}
          isReducedMotion={isReducedMotion}
          globalReplayToken={globalReplayToken}
        />

        <Separator />

        <MessageCaretSection
          locale={locale}
          isReducedMotion={isReducedMotion}
          globalReplayToken={globalReplayToken}
        />
      </main>
    </div>
  );
};
