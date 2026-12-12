import { formatContrastRatio, getContrastRating } from "@sahm/shared";

import {
  getTranslator,
  type Translator,
} from "@/common/utils/get-translator.util";
import type { Locale } from "@/config/locales.const";

import type {
  ColorGroupSection,
  ColorSwatchEntry,
} from "../types/brand-guide.types";
import { SectionHeading } from "./section-heading";

interface ColorSwatchTileProps {
  hex: string | null;
  pairHex: string | null;
  labelHex: string | null;
  contrast: number | null;
  schemeLabel: string;
  noDarkVariantLabel: string;
  specimenLetters: string;
  isTextToken: boolean;
  isBorderToken: boolean;
}

const ColorSwatchTile = ({
  hex,
  pairHex,
  labelHex,
  contrast,
  schemeLabel,
  noDarkVariantLabel,
  specimenLetters,
  isTextToken,
  isBorderToken,
}: ColorSwatchTileProps) => {
  if (!hex) {
    return (
      <div className="flex flex-col justify-between rounded-md border border-dashed border-border bg-surface-muted/40 p-md">
        <span className="text-body-sm text-on-surface-muted">
          {schemeLabel}
        </span>
        <span className="pt-lg text-body-sm text-on-surface-muted">
          {noDarkVariantLabel}
        </span>
      </div>
    );
  }

  const previewStyle = isBorderToken
    ? {
        backgroundColor: hex,
        color: labelHex ?? undefined,
      }
    : isTextToken
      ? {
          backgroundColor: pairHex ?? undefined,
          color: hex,
        }
      : {
          backgroundColor: hex,
          color: pairHex ?? undefined,
        };

  const rating = contrast !== null ? getContrastRating(contrast) : null;

  return (
    <div className="flex flex-col gap-xs">
      <div
        className="flex h-composer-height items-end justify-between rounded-md border border-border px-md py-sm"
        style={previewStyle}
      >
        <span className="text-heading-md font-semibold">
          {isBorderToken ? "" : specimenLetters}
        </span>
        <span className="text-body-sm opacity-80">{schemeLabel}</span>
      </div>
      <div className="flex items-baseline justify-between gap-sm text-body-sm">
        <bdi dir="ltr" className="font-code text-on-surface tabular-nums">
          {hex}
        </bdi>
        {contrast !== null && rating ? (
          <bdi
            dir="ltr"
            className="font-code text-on-surface-muted tabular-nums"
          >
            {formatContrastRatio(contrast)} {rating}
          </bdi>
        ) : null}
      </div>
    </div>
  );
};

interface ColorSwatchRowProps {
  entry: ColorSwatchEntry;
  t: Translator<"brandGuide.colors">;
}

const ColorSwatchRow = ({ entry, t }: ColorSwatchRowProps) => (
  <article className="flex flex-col gap-md border-b border-border py-lg">
    <div className="flex flex-wrap items-baseline justify-between gap-sm">
      <bdi
        dir="ltr"
        className="font-code text-heading-sm font-semibold text-on-surface"
      >
        {entry.name}
      </bdi>
      {entry.pairedTokenName ? (
        <span className="text-body-sm text-on-surface-muted">
          {t("pairedWithPrefix")}{" "}
          <bdi dir="ltr" className="font-code text-on-surface">
            {entry.pairedTokenName}
          </bdi>
        </span>
      ) : null}
    </div>
    <div className="grid grid-cols-2 gap-md">
      <ColorSwatchTile
        hex={entry.lightHex}
        pairHex={entry.lightPairHex}
        labelHex={entry.lightLabelHex}
        contrast={entry.lightContrast}
        schemeLabel={t("lightLabel")}
        noDarkVariantLabel={t("noDarkVariant")}
        specimenLetters={t("specimenLetters")}
        isTextToken={entry.isTextToken}
        isBorderToken={entry.isBorderToken}
      />
      <ColorSwatchTile
        hex={entry.darkHex}
        pairHex={entry.darkPairHex}
        labelHex={entry.darkLabelHex}
        contrast={entry.darkContrast}
        schemeLabel={t("darkLabel")}
        noDarkVariantLabel={t("noDarkVariant")}
        specimenLetters={t("specimenLetters")}
        isTextToken={entry.isTextToken}
        isBorderToken={entry.isBorderToken}
      />
    </div>
  </article>
);

interface ColorPaletteSectionProps {
  groups: readonly ColorGroupSection[];
  locale: Locale;
}

export const ColorPaletteSection = ({
  groups,
  locale,
}: ColorPaletteSectionProps) => {
  const t = getTranslator(locale, "brandGuide.colors");

  return (
    <section
      id="colors"
      className="scroll-mt-lg space-y-xl md:scroll-mt-composer-height"
    >
      <SectionHeading title={t("heading")} description={t("description")} />

      <div className="space-y-2xl">
        {groups.map((group) => (
          <div key={group.id} className="space-y-sm">
            <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
              {t(`groups.${group.id}`)}
            </h3>
            <div className="grid grid-cols-1 gap-x-xl md:grid-cols-2">
              {group.items.map((entry) => (
                <ColorSwatchRow key={entry.name} entry={entry} t={t} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
