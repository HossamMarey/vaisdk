import { BRAND_GUIDE_COPY } from "@sahm/i18n";
import { formatContrastRatio, getContrastRating } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

import type {
  ColorGroupSection,
  ColorSwatchEntry,
} from "../types/brand-guide.types";

interface ColorSwatchTileProps {
  hex: string | null;
  pairHex: string | null;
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
        backgroundColor: pairHex ?? undefined,
        borderColor: hex,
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
        className="flex h-16 items-end justify-between rounded-md border border-border px-md py-sm"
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
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["colors"];
}

const ColorSwatchRow = ({ entry, copy }: ColorSwatchRowProps) => (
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
          {copy.pairedWithPrefix}{" "}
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
        contrast={entry.lightContrast}
        schemeLabel={copy.lightLabel}
        noDarkVariantLabel={copy.noDarkVariant}
        specimenLetters={copy.specimenLetters}
        isTextToken={entry.isTextToken}
        isBorderToken={entry.isBorderToken}
      />
      <ColorSwatchTile
        hex={entry.darkHex}
        pairHex={entry.darkPairHex}
        contrast={entry.darkContrast}
        schemeLabel={copy.darkLabel}
        noDarkVariantLabel={copy.noDarkVariant}
        specimenLetters={copy.specimenLetters}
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
  const copy = BRAND_GUIDE_COPY[locale].colors;

  return (
    <section id="colors" className="scroll-mt-20 space-y-xl">
      <div className="space-y-xs">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {copy.heading}
        </h2>
        <p className="max-w-message-max-width text-body-md leading-body-md text-on-surface-muted rtl:text-body-md-ar rtl:leading-body-md-ar">
          {copy.description}
        </p>
      </div>

      <div className="space-y-2xl">
        {groups.map((group) => (
          <div key={group.id} className="space-y-sm">
            <h3 className="border-b border-border pb-sm text-heading-sm font-semibold text-on-surface rtl:text-heading-sm-ar">
              {copy.groups[group.id]}
            </h3>
            <div className="grid grid-cols-1 gap-x-xl md:grid-cols-2">
              {group.items.map((entry) => (
                <ColorSwatchRow key={entry.name} entry={entry} copy={copy} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
