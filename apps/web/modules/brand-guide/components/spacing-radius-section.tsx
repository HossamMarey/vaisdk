import { getTranslator } from "@/common/utils/get-translator.util";
import type { Locale } from "@/config/locales.const";

import type { RadiusEntry, SpacingEntry } from "../types/brand-guide.types";
import { SectionHeading } from "./section-heading";

interface SpacingRadiusSectionProps {
  spacing: readonly SpacingEntry[];
  radii: readonly RadiusEntry[];
  locale: Locale;
}

export const SpacingRadiusSection = ({
  spacing,
  radii,
  locale,
}: SpacingRadiusSectionProps) => {
  const t = getTranslator(locale, "brandGuide.spacingAndRadius");
  const scaleSteps = spacing.filter((entry) => !entry.isLayoutDimension);
  const layoutDimensions = spacing.filter((entry) => entry.isLayoutDimension);

  return (
    <section
      id="spacing-radius"
      className="scroll-mt-lg space-y-2xl md:scroll-mt-composer-height"
    >
      <SectionHeading title={t("heading")} description={t("description")} />

      <div className="grid grid-cols-1 gap-2xl lg:grid-cols-2">
        <div className="space-y-md">
          <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
            {t("spacingScaleTitle")}
          </h3>
          <div className="divide-y divide-border">
            {scaleSteps.map((entry) => (
              <div
                key={entry.name}
                className="grid grid-cols-3 items-center gap-lg py-md"
              >
                <div className="col-span-1 flex items-baseline gap-md">
                  <bdi
                    dir="ltr"
                    className="font-code text-body-sm font-medium text-on-surface"
                  >
                    {entry.name}
                  </bdi>
                  <bdi
                    dir="ltr"
                    className="font-code text-body-sm text-on-surface-muted tabular-nums"
                  >
                    {entry.value}px
                  </bdi>
                </div>
                <div className="col-span-2 flex items-center">
                  <div
                    className="h-md rounded-sm bg-primary"
                    style={{ width: `${entry.value}px` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-md">
          <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
            {t("layoutDimensionsTitle")}
          </h3>
          <div className="divide-y divide-border">
            {layoutDimensions.map((entry) => (
              <div key={entry.name} className="space-y-sm py-md">
                <div className="flex items-baseline justify-between gap-md">
                  <bdi
                    dir="ltr"
                    className="font-code text-body-sm font-medium text-on-surface"
                  >
                    {entry.name}
                  </bdi>
                  <bdi
                    dir="ltr"
                    className="font-code text-body-sm text-on-surface-muted tabular-nums"
                  >
                    {entry.value}px
                  </bdi>
                </div>
                <div className="w-full overflow-hidden rounded-sm bg-surface-muted">
                  <div
                    className="h-sm max-w-full rounded-sm bg-primary"
                    style={{ width: `${entry.value}px` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        id="radius"
        className="scroll-mt-lg space-y-md md:scroll-mt-composer-height"
      >
        <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
          {t("radiusScaleTitle")}
        </h3>
        <div className="grid grid-cols-2 gap-lg sm:grid-cols-3 lg:grid-cols-5">
          {radii.map((entry) => (
            <div key={entry.name} className="flex flex-col gap-sm">
              <div className="flex items-center justify-center rounded-md border border-border bg-surface-elevated p-lg">
                <div
                  className="h-3xl w-full border-2 border-primary bg-accent"
                  style={{ borderRadius: `${entry.value}px` }}
                />
              </div>
              <div className="flex items-baseline justify-between gap-sm text-body-sm">
                <bdi
                  dir="ltr"
                  className="font-code font-medium text-on-surface"
                >
                  {entry.name}
                </bdi>
                {entry.isPill ? (
                  <span className="text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar">
                    {t("pillLabel")}
                  </span>
                ) : (
                  <bdi
                    dir="ltr"
                    className="font-code text-on-surface-muted tabular-nums"
                  >
                    {entry.value}px
                  </bdi>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
