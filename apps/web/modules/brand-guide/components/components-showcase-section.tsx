import { ArrowUp, Check, Globe, Search } from "lucide-react";
import type { CSSProperties } from "react";

import { tokens } from "@sahm/brand/tokens";
import { BRAND_GUIDE_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

import type {
  ComponentGroupEntry,
  ComponentTokenSpec,
} from "../types/brand-guide.types";
import { resolveComponentTypography } from "../utils/brand-tokens.util";
import { SectionHeading } from "./section-heading";

const INLINE_COMPONENTS = new Set([
  "button-primary",
  "button-ghost",
  "source-chip",
]);

const toDimension = (value: number | string | undefined): string | undefined =>
  typeof value === "number" ? `${value}px` : value;

const toComponentStyle = (
  spec: ComponentTokenSpec,
  locale: Locale,
  isMonospace = false,
): CSSProperties => {
  const typography = resolveComponentTypography(
    spec.typography,
    locale,
    tokens.typography,
    isMonospace,
  );
  const isArabicText = locale === "ar" && !isMonospace;

  return {
    backgroundColor: spec.backgroundColor,
    color: spec.textColor,
    borderRadius: toDimension(spec.rounded),
    padding: toDimension(spec.padding),
    minHeight: toDimension(spec.height),
    fontFamily: typography
      ? `"${typography.fontFamily}", ${isMonospace ? "monospace" : "sans-serif"}`
      : undefined,
    fontSize: typography ? `${typography.fontSize}px` : undefined,
    fontWeight: typography ? typography.fontWeight : undefined,
    lineHeight: typography ? `${typography.lineHeight}px` : undefined,
    letterSpacing: typography
      ? isArabicText
        ? "0px"
        : `${typography.letterSpacing}px`
      : undefined,
  };
};

interface TokenSpecListProps {
  spec: ComponentTokenSpec;
  locale: Locale;
  isMonospace: boolean;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"]["props"];
}

const TokenSpecList = ({
  spec,
  locale,
  isMonospace,
  copy,
}: TokenSpecListProps) => {
  const entries: Array<[string, string]> = [];
  if (spec.backgroundColor)
    entries.push([copy.background, spec.backgroundColor]);
  if (spec.textColor) entries.push([copy.text, spec.textColor]);
  if (spec.rounded !== undefined) {
    entries.push([copy.radius, toDimension(spec.rounded) ?? ""]);
  }
  if (spec.padding !== undefined) {
    entries.push([copy.padding, toDimension(spec.padding) ?? ""]);
  }
  if (spec.height !== undefined) {
    entries.push([copy.height, toDimension(spec.height) ?? ""]);
  }
  if (spec.width !== undefined) {
    entries.push([copy.width, toDimension(spec.width) ?? ""]);
  }

  const resolvedTypography = resolveComponentTypography(
    spec.typography,
    locale,
    tokens.typography,
    isMonospace,
  );
  if (resolvedTypography) {
    entries.push([
      copy.typography,
      `${resolvedTypography.fontFamily} ${resolvedTypography.fontSize}px`,
    ]);
  }

  return (
    <dl className="flex flex-wrap gap-x-lg gap-y-xs text-body-sm rtl:text-body-sm-ar">
      {entries.map(([label, value]) => (
        <div key={label} className="flex items-baseline gap-xs">
          <dt className="text-on-surface-muted">{label}:</dt>
          <dd className="font-code text-on-surface tabular-nums">
            <bdi dir="ltr">{value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
};

interface ComponentSampleProps {
  baseName: string;
  spec: ComponentTokenSpec;
  locale: Locale;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"];
  isDisabled?: boolean;
  activeItemSpec?: ComponentTokenSpec;
}

const ComponentSample = ({
  baseName,
  spec,
  locale,
  copy,
  isDisabled = false,
  activeItemSpec,
}: ComponentSampleProps) => {
  if (baseName === "button-primary") {
    return (
      <button
        type="button"
        disabled={isDisabled}
        className="inline-flex items-center justify-center px-lg transition-opacity duration-150 motion-reduce:transition-none"
        style={toComponentStyle(spec, locale)}
      >
        {copy.samples.primaryButton}
      </button>
    );
  }

  if (baseName === "button-ghost") {
    return (
      <button
        type="button"
        disabled={isDisabled}
        className="inline-flex items-center justify-center border border-border px-lg transition-colors duration-150 hover:bg-surface-muted motion-reduce:transition-none"
        style={toComponentStyle(spec, locale)}
      >
        {copy.samples.ghostButton}
      </button>
    );
  }

  if (baseName === "popover-menu") {
    const activeStyle = activeItemSpec
      ? {
          backgroundColor: activeItemSpec.backgroundColor,
          color: activeItemSpec.textColor,
        }
      : undefined;

    return (
      <div
        className="max-w-full border border-border shadow-sm"
        style={{
          ...toComponentStyle(spec, locale),
          width: toDimension(spec.width),
        }}
      >
        <div className="px-sm py-xs text-body-sm text-on-surface-muted rtl:text-body-sm-ar">
          {copy.samples.popoverSectionOptional}
        </div>
        <div className="flex items-center gap-sm rounded-md px-sm py-sm">
          <Globe className="size-lg shrink-0" />
          <span>{copy.samples.popoverItemWebSearch}</span>
        </div>
        <div className="mt-xs border-t border-border px-sm pt-sm pb-xs text-body-sm text-on-surface-muted rtl:text-body-sm-ar">
          {copy.samples.popoverSectionModels}
        </div>
        <div className="rounded-md px-sm py-sm">
          {copy.samples.popoverItemDefaultModel}
        </div>
        <div
          className="flex items-center justify-between rounded-md px-sm py-sm font-medium"
          style={activeStyle}
        >
          <span>{copy.samples.popoverItemActiveModel}</span>
          <Check className="size-lg shrink-0" />
        </div>
      </div>
    );
  }

  if (baseName === "message-user") {
    return (
      <div className="flex justify-end">
        <div
          dir="auto"
          className="max-w-message-max-width"
          style={toComponentStyle(spec, locale)}
        >
          {copy.samples.userMessage}
        </div>
      </div>
    );
  }

  if (baseName === "message-assistant") {
    return (
      <div
        dir="auto"
        className="max-w-message-max-width border border-border"
        style={toComponentStyle(spec, locale)}
      >
        {copy.samples.assistantMessage}
      </div>
    );
  }

  if (baseName === "composer") {
    return (
      <div
        className="flex max-w-message-max-width items-center justify-between gap-md border border-border shadow-sm"
        style={toComponentStyle(spec, locale)}
      >
        <span className="text-on-surface-muted">
          {copy.samples.composerPlaceholder}
        </span>
        <span className="inline-flex size-2xl shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
          <ArrowUp className="size-lg" />
        </span>
      </div>
    );
  }

  if (baseName === "tool-call-card") {
    return (
      <div
        className="flex max-w-message-max-width items-center justify-between gap-md border border-border"
        style={toComponentStyle(spec, locale)}
      >
        <span className="flex items-center gap-sm font-medium">
          <Search className="size-lg shrink-0 text-on-surface-muted" />
          {copy.samples.toolCallTitle}
        </span>
        <span className="text-on-surface-muted">
          {copy.samples.toolCallStatus}
        </span>
      </div>
    );
  }

  if (baseName === "source-chip") {
    return (
      <span
        className="inline-flex items-center gap-xs px-md py-xs"
        style={toComponentStyle(spec, locale)}
      >
        <bdi dir="ltr" className="tabular-nums">
          [{copy.samples.sourceChipLabel}]
        </bdi>
        <bdi dir="ltr">{copy.samples.sourceChipHost}</bdi>
      </span>
    );
  }

  if (baseName === "code-block") {
    return (
      <div
        dir="ltr"
        className="max-w-message-max-width overflow-x-auto border border-border text-start"
        style={toComponentStyle(spec, locale, true)}
      >
        <div className="mb-sm text-body-sm opacity-75">
          {copy.samples.codeBlockLanguage}
        </div>
        <pre className="m-0">
          <code>{copy.samples.codeBlockSnippet}</code>
        </pre>
      </div>
    );
  }

  if (baseName === "sheet") {
    return (
      <div
        className="max-w-message-max-width space-y-sm border border-border shadow-sm"
        style={toComponentStyle(spec, locale)}
      >
        <div className="text-heading-md font-semibold rtl:text-heading-md-ar rtl:leading-heading-md-ar rtl:tracking-heading-md-ar">
          {copy.samples.sheetTitle}
        </div>
        <p className="text-on-surface-muted">{copy.samples.sheetBody}</p>
      </div>
    );
  }

  return (
    <div
      className="max-w-message-max-width border border-border"
      style={toComponentStyle(spec, locale)}
    >
      <bdi dir="ltr" className="font-code">
        {baseName}
      </bdi>
    </div>
  );
};

interface ComponentPreviewProps {
  group: ComponentGroupEntry;
  locale: Locale;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"];
}

const ComponentPreview = ({ group, locale, copy }: ComponentPreviewProps) => {
  const { baseName, baseToken, states } = group;
  const stateLabels: Readonly<Record<string, string>> = copy.states;

  if (baseName === "popover-menu") {
    const activeState = states.find((variant) => variant.stateKey === "active");
    const extraStates = states.filter(
      (variant) => variant.stateKey !== "active",
    );

    return (
      <div className="space-y-lg">
        <div className="space-y-sm">
          <ComponentSample
            baseName={baseName}
            spec={baseToken}
            locale={locale}
            copy={copy}
            {...(activeState ? { activeItemSpec: activeState.token } : {})}
          />
          {activeState ? (
            <div className="flex flex-wrap items-baseline gap-sm text-body-sm text-on-surface-muted rtl:text-body-sm-ar">
              <span>
                {stateLabels[activeState.stateKey] ?? activeState.stateKey}:
              </span>
              <bdi dir="ltr" className="font-code text-on-surface">
                {activeState.name}
              </bdi>
              {activeState.token.backgroundColor ||
              activeState.token.textColor ? (
                <bdi dir="ltr" className="font-code tabular-nums">
                  ({activeState.token.backgroundColor ?? "-"} /{" "}
                  {activeState.token.textColor ?? "-"})
                </bdi>
              ) : null}
            </div>
          ) : null}
        </div>

        {extraStates.length > 0 ? (
          <div className="flex flex-wrap gap-lg">
            {extraStates.map((variant) => (
              <div
                key={variant.name}
                className="flex flex-col items-start gap-sm"
              >
                <ComponentSample
                  baseName={baseName}
                  spec={{ ...baseToken, ...variant.token }}
                  locale={locale}
                  copy={copy}
                  isDisabled={variant.stateKey === "disabled"}
                />
                <div className="flex flex-col text-body-sm rtl:text-body-sm-ar">
                  <span className="font-medium text-on-surface">
                    {stateLabels[variant.stateKey] ?? variant.stateKey}
                  </span>
                  <bdi dir="ltr" className="font-code text-on-surface-muted">
                    {variant.name}
                  </bdi>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  if (states.length === 0) {
    return (
      <div>
        <ComponentSample
          baseName={baseName}
          spec={baseToken}
          locale={locale}
          copy={copy}
        />
      </div>
    );
  }

  const allStates = [
    {
      name: baseName,
      stateKey: "default",
      label: copy.states.default,
      token: baseToken,
    },
    ...states.map((variant) => ({
      name: variant.name,
      stateKey: variant.stateKey,
      label: stateLabels[variant.stateKey] ?? variant.stateKey,
      token: { ...baseToken, ...variant.token },
    })),
  ];

  const isInline = INLINE_COMPONENTS.has(baseName);

  return (
    <div className={isInline ? "flex flex-wrap gap-lg" : "space-y-lg"}>
      {allStates.map((item) => (
        <div
          key={item.name}
          className={
            isInline
              ? "flex flex-col items-start gap-sm"
              : "flex flex-col gap-sm"
          }
        >
          <ComponentSample
            baseName={baseName}
            spec={item.token}
            locale={locale}
            copy={copy}
            isDisabled={item.stateKey === "disabled"}
          />
          <div className="flex flex-col text-body-sm rtl:text-body-sm-ar">
            <span className="font-medium text-on-surface">{item.label}</span>
            <bdi dir="ltr" className="font-code text-on-surface-muted">
              {item.name}
            </bdi>
          </div>
        </div>
      ))}
    </div>
  );
};

interface ComponentsShowcaseSectionProps {
  groups: readonly ComponentGroupEntry[];
  locale: Locale;
}

export const ComponentsShowcaseSection = ({
  groups,
  locale,
}: ComponentsShowcaseSectionProps) => {
  const copy = BRAND_GUIDE_COPY[locale].components;

  return (
    <section
      id="components"
      className="scroll-mt-lg space-y-xl md:scroll-mt-composer-height"
    >
      <SectionHeading title={copy.heading} description={copy.description} />

      <div className="divide-y divide-border border-t border-b border-border">
        {groups.map((group) => (
          <article key={group.baseName} className="space-y-lg py-xl">
            <div className="flex flex-wrap items-baseline justify-between gap-sm">
              <bdi
                dir="ltr"
                className="font-code text-heading-sm font-semibold text-on-surface"
              >
                {group.baseName}
              </bdi>
              <TokenSpecList
                spec={group.baseToken}
                locale={locale}
                isMonospace={group.baseName === "code-block"}
                copy={copy.props}
              />
            </div>
            <ComponentPreview group={group} locale={locale} copy={copy} />
          </article>
        ))}
      </div>
    </section>
  );
};
