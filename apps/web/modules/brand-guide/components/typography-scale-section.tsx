import { BRAND_GUIDE_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

import type {
  TypographyPairEntry,
  TypographyTokenSpec,
} from "../types/brand-guide.types";

interface TypographySpecimenProps {
  tokenName: string;
  spec: TypographyTokenSpec;
  scriptLabel: string;
  specimenText: string;
  direction: "ltr" | "rtl";
}

const TypographySpecimen = ({
  tokenName,
  spec,
  scriptLabel,
  specimenText,
  direction,
}: TypographySpecimenProps) => (
  <div className="flex flex-col gap-sm">
    <div className="flex flex-wrap items-baseline justify-between gap-sm text-body-sm text-on-surface-muted">
      <span className="flex items-baseline gap-sm">
        <bdi dir="ltr" className="font-code font-medium text-on-surface">
          {tokenName}
        </bdi>
        <span>{scriptLabel}</span>
      </span>
      <bdi dir="ltr" className="font-code tabular-nums">
        {spec.fontFamily} · {spec.fontSize}px / {spec.lineHeight}px ·{" "}
        {spec.fontWeight}
        {spec.letterSpacing !== 0 ? ` · ${spec.letterSpacing}px` : ""}
      </bdi>
    </div>
    <p
      dir={direction}
      className="text-start text-on-surface"
      style={{
        fontFamily: `"${spec.fontFamily}", sans-serif`,
        fontSize: `${spec.fontSize}px`,
        fontWeight: spec.fontWeight,
        lineHeight: `${spec.lineHeight}px`,
        letterSpacing: `${spec.letterSpacing}px`,
      }}
    >
      {specimenText}
    </p>
  </div>
);

interface TypographyScaleSectionProps {
  pairs: readonly TypographyPairEntry[];
  locale: Locale;
}

export const TypographyScaleSection = ({
  pairs,
  locale,
}: TypographyScaleSectionProps) => {
  const copy = BRAND_GUIDE_COPY[locale].typography;
  const specimens: Readonly<Record<string, string>> = copy.specimens;

  return (
    <section id="typography" className="scroll-mt-20 space-y-xl">
      <div className="space-y-xs">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {copy.heading}
        </h2>
        <p className="max-w-message-max-width text-body-md leading-body-md text-on-surface-muted rtl:text-body-md-ar rtl:leading-body-md-ar">
          {copy.description}
        </p>
      </div>

      <div className="divide-y divide-border border-t border-b border-border">
        {pairs.map((pair) => {
          if (pair.isMonospace && pair.latinSpec) {
            return (
              <div key={pair.baseName} className="space-y-md py-xl">
                <div className="flex flex-wrap items-baseline justify-between gap-sm text-body-sm text-on-surface-muted">
                  <span className="flex items-baseline gap-sm">
                    <bdi
                      dir="ltr"
                      className="font-code font-medium text-on-surface"
                    >
                      {pair.baseName}
                    </bdi>
                    <span>{copy.codeLabel}</span>
                  </span>
                  <bdi dir="ltr" className="font-code tabular-nums">
                    {pair.latinSpec.fontFamily} · {pair.latinSpec.fontSize}px /{" "}
                    {pair.latinSpec.lineHeight}px · {pair.latinSpec.fontWeight}
                  </bdi>
                </div>
                <pre
                  dir="ltr"
                  className="overflow-x-auto rounded-md border border-border bg-code-bg p-lg text-start text-on-code"
                  style={{
                    fontFamily: `"${pair.latinSpec.fontFamily}", monospace`,
                    fontSize: `${pair.latinSpec.fontSize}px`,
                    fontWeight: pair.latinSpec.fontWeight,
                    lineHeight: `${pair.latinSpec.lineHeight}px`,
                    letterSpacing: `${pair.latinSpec.letterSpacing}px`,
                  }}
                >
                  <code>{specimens[pair.baseName] ?? pair.baseName}</code>
                </pre>
              </div>
            );
          }

          return (
            <div
              key={pair.baseName}
              className="grid grid-cols-1 gap-xl py-xl lg:grid-cols-2"
            >
              {pair.latinSpec ? (
                <TypographySpecimen
                  tokenName={pair.baseName}
                  spec={pair.latinSpec}
                  scriptLabel={copy.latinLabel}
                  specimenText={specimens[pair.baseName] ?? pair.baseName}
                  direction="ltr"
                />
              ) : null}
              {pair.arabicSpec && pair.arabicName ? (
                <TypographySpecimen
                  tokenName={pair.arabicName}
                  spec={pair.arabicSpec}
                  scriptLabel={copy.arabicLabel}
                  specimenText={specimens[pair.arabicName] ?? pair.arabicName}
                  direction="rtl"
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};
