import { Globe } from "lucide-react";
import Link from "next/link";

import { components } from "@sahm/brand/components";
import { tokens } from "@sahm/brand/tokens";

import { getTranslator } from "@/common/utils/get-translator.util";
import type { Locale } from "@/config/locales.const";

import {
  buildColorGroups,
  buildComponentGroups,
  buildRadiusEntries,
  buildSpacingEntries,
  buildTypographyPairs,
} from "../utils/brand-tokens.util";
import { ColorPaletteSection } from "./color-palette-section";
import { ComponentsShowcaseSection } from "./components-showcase-section";
import { MotionSection } from "./motion-section";
import { SpacingRadiusSection } from "./spacing-radius-section";
import { TypographyScaleSection } from "./typography-scale-section";

interface BrandGuideProps {
  locale: Locale;
}

export const BrandGuide = ({ locale }: BrandGuideProps) => {
  const t = getTranslator(locale, "brandGuide");
  const tApp = getTranslator(locale, "app");
  const alternateLocale: Locale = locale === "en" ? "ar" : "en";

  const colorGroups = buildColorGroups(tokens.colors);
  const typographyPairs = buildTypographyPairs(tokens.typography);
  const spacingEntries = buildSpacingEntries(tokens.spacing);
  const radiusEntries = buildRadiusEntries(tokens.rounded);
  const componentGroups = buildComponentGroups(components);

  const colorCount = Object.keys(tokens.colors).length;
  const typographyCount = Object.keys(tokens.typography).length;
  const spacingCount = Object.keys(tokens.spacing).length;
  const radiusCount = Object.keys(tokens.rounded).length;
  const componentCount = Object.keys(components).length;

  const sectionLinks = [
    { href: "#colors", label: t("nav.colors") },
    { href: "#typography", label: t("nav.typography") },
    { href: "#spacing-radius", label: t("nav.spacing") },
    { href: "#radius", label: t("nav.radius") },
    { href: "#motion", label: t("nav.motion") },
    { href: "#components", label: t("nav.components") },
  ];

  return (
    <div className="min-h-screen bg-surface text-on-surface">
      <nav className="border-b border-border bg-surface/95 backdrop-blur-sm md:sticky md:top-0 md:z-10">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-lg px-lg py-md sm:px-xl">
          <Link
            href={`/${locale}`}
            className="font-display text-heading-md font-semibold tracking-heading-md text-on-surface rtl:font-display-ar rtl:text-heading-md-ar rtl:tracking-heading-md-ar"
          >
            {tApp("name")}
          </Link>

          <div className="hidden items-center gap-xl text-body-sm font-medium text-on-surface-muted md:flex rtl:text-body-sm-ar">
            {sectionLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors duration-micro hover:text-on-surface motion-reduce:transition-none"
              >
                {item.label}
              </a>
            ))}
          </div>

          <Link
            href={`/${alternateLocale}/brand`}
            className="inline-flex items-center gap-xs rounded-md border border-border bg-surface-elevated px-md py-xs text-label font-medium text-on-surface transition-colors duration-micro hover:bg-surface-muted motion-reduce:transition-none rtl:text-label-ar"
          >
            <Globe className="size-lg shrink-0 text-on-surface-muted" />
            <span
              lang={alternateLocale}
              dir={alternateLocale === "ar" ? "rtl" : "ltr"}
              className={
                alternateLocale === "ar"
                  ? "font-label-ar text-label-ar leading-label-ar tracking-label-ar"
                  : "font-label text-label leading-label tracking-label"
              }
            >
              {t("switchLocaleLabel")}
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-lg overflow-x-auto border-t border-border px-lg py-sm text-body-sm font-medium text-on-surface-muted md:hidden rtl:text-body-sm-ar">
          {sectionLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="shrink-0 whitespace-nowrap transition-colors duration-micro hover:text-on-surface motion-reduce:transition-none"
            >
              {item.label}
            </a>
          ))}
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-lg py-2xl sm:px-xl sm:py-3xl">
        <header className="space-y-md border-b border-border pb-2xl">
          <h1 className="font-display text-display leading-display font-semibold tracking-display text-on-surface rtl:font-display-ar rtl:text-display-ar rtl:leading-display-ar rtl:tracking-display-ar">
            {t("pageTitle")}
          </h1>
          <p className="max-w-message-max-width text-body-lg leading-body-lg text-on-surface-muted rtl:text-body-lg-ar rtl:leading-body-lg-ar">
            {t("pageSummary")}
          </p>
          <p className="flex flex-wrap gap-x-xl gap-y-xs pt-xs text-body-sm text-on-surface-muted tabular-nums rtl:text-body-sm-ar">
            <span>
              <strong className="font-semibold text-on-surface">
                {colorCount}
              </strong>{" "}
              {t("counts.colors")}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">
                {typographyCount}
              </strong>{" "}
              {t("counts.typography")}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">
                {spacingCount}
              </strong>{" "}
              {t("counts.spacing")}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">
                {radiusCount}
              </strong>{" "}
              {t("counts.radius")}
            </span>
            <span>
              <strong className="font-semibold text-on-surface">
                {componentCount}
              </strong>{" "}
              {t("counts.components")}
            </span>
          </p>
        </header>

        <div className="space-y-3xl pt-2xl">
          <ColorPaletteSection groups={colorGroups} locale={locale} />
          <TypographyScaleSection pairs={typographyPairs} locale={locale} />
          <SpacingRadiusSection
            spacing={spacingEntries}
            radii={radiusEntries}
            locale={locale}
          />
          <MotionSection locale={locale} />
          <ComponentsShowcaseSection groups={componentGroups} locale={locale} />
        </div>
      </main>
    </div>
  );
};
