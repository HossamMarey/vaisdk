import { ArrowUp, Check, Globe, Search } from "lucide-react";
import type { CSSProperties } from "react";

import { BRAND_GUIDE_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

import type {
  ComponentGroupEntry,
  ComponentTokenSpec,
} from "../types/brand-guide.types";

const toDimension = (value: number | string | undefined): string | undefined =>
  typeof value === "number" ? `${value}px` : value;

const toComponentStyle = (
  spec: ComponentTokenSpec,
  isMonospace = false,
): CSSProperties => ({
  backgroundColor: spec.backgroundColor,
  color: spec.textColor,
  borderRadius: toDimension(spec.rounded),
  padding: toDimension(spec.padding),
  minHeight: toDimension(spec.height),
  fontFamily: spec.typography
    ? `"${spec.typography.fontFamily}", ${isMonospace ? "monospace" : "sans-serif"}`
    : undefined,
  fontSize: spec.typography ? `${spec.typography.fontSize}px` : undefined,
  fontWeight: spec.typography ? spec.typography.fontWeight : undefined,
  lineHeight: spec.typography ? `${spec.typography.lineHeight}px` : undefined,
  letterSpacing: spec.typography
    ? `${spec.typography.letterSpacing}px`
    : undefined,
});

interface TokenSpecListProps {
  spec: ComponentTokenSpec;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"]["props"];
}

const TokenSpecList = ({ spec, copy }: TokenSpecListProps) => {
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
  if (spec.typography) {
    entries.push([
      copy.typography,
      `${spec.typography.fontFamily} ${spec.typography.fontSize}px`,
    ]);
  }

  return (
    <dl className="flex flex-wrap gap-x-lg gap-y-xs text-body-sm">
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

interface ComponentPreviewProps {
  group: ComponentGroupEntry;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"];
}

const ComponentPreview = ({ group, copy }: ComponentPreviewProps) => {
  const { baseName, baseToken, states } = group;

  if (baseName === "button-primary") {
    const allStates = [
      { name: baseName, label: copy.states.default, token: baseToken },
      ...states.map((variant) => ({
        name: variant.name,
        label: copy.states[variant.stateKey],
        token: { ...baseToken, ...variant.token },
      })),
    ];

    return (
      <div className="flex flex-wrap gap-lg">
        {allStates.map((item) => (
          <div key={item.name} className="flex flex-col items-start gap-sm">
            <button
              type="button"
              disabled={item.name.endsWith("-disabled")}
              className="inline-flex items-center justify-center px-lg transition-opacity duration-150"
              style={toComponentStyle(item.token)}
            >
              {copy.samples.primaryButton}
            </button>
            <div className="flex flex-col text-body-sm">
              <span className="font-medium text-on-surface">{item.label}</span>
              <bdi dir="ltr" className="font-code text-on-surface-muted">
                {item.name}
              </bdi>
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (baseName === "button-ghost") {
    return (
      <div>
        <button
          type="button"
          className="inline-flex items-center justify-center border border-border px-lg transition-colors duration-150 hover:bg-surface-muted"
          style={toComponentStyle(baseToken)}
        >
          {copy.samples.ghostButton}
        </button>
      </div>
    );
  }

  if (baseName === "popover-menu") {
    const activeState = states.find((variant) => variant.stateKey === "active");
    const activeStyle = activeState
      ? {
          backgroundColor: activeState.token.backgroundColor,
          color: activeState.token.textColor,
        }
      : undefined;

    return (
      <div className="space-y-sm">
        <div
          className="max-w-full border border-border shadow-sm"
          style={{
            ...toComponentStyle(baseToken),
            width: toDimension(baseToken.width),
          }}
        >
          <div className="px-sm py-xs text-body-sm text-on-surface-muted">
            {copy.samples.popoverSectionOptional}
          </div>
          <div className="flex items-center gap-sm rounded-md px-sm py-sm">
            <Globe className="size-4 shrink-0" />
            <span>{copy.samples.popoverItemWebSearch}</span>
          </div>
          <div className="mt-xs border-t border-border px-sm pt-sm pb-xs text-body-sm text-on-surface-muted">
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
            <Check className="size-4 shrink-0" />
          </div>
        </div>
        {activeState ? (
          <div className="flex flex-wrap items-baseline gap-sm text-body-sm text-on-surface-muted">
            <span>{copy.states.active}:</span>
            <bdi dir="ltr" className="font-code text-on-surface">
              {activeState.name}
            </bdi>
            <bdi dir="ltr" className="font-code tabular-nums">
              ({activeState.token.backgroundColor} /{" "}
              {activeState.token.textColor})
            </bdi>
          </div>
        ) : null}
      </div>
    );
  }

  if (baseName === "message-user") {
    return (
      <div className="flex justify-end">
        <div
          dir="auto"
          className="max-w-message-max-width"
          style={toComponentStyle(baseToken)}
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
        style={toComponentStyle(baseToken)}
      >
        {copy.samples.assistantMessage}
      </div>
    );
  }

  if (baseName === "composer") {
    return (
      <div
        className="flex max-w-message-max-width items-center justify-between gap-md border border-border shadow-sm"
        style={toComponentStyle(baseToken)}
      >
        <span className="text-on-surface-muted">
          {copy.samples.composerPlaceholder}
        </span>
        <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
          <ArrowUp className="size-4" />
        </span>
      </div>
    );
  }

  if (baseName === "tool-call-card") {
    return (
      <div
        className="flex max-w-message-max-width items-center justify-between gap-md border border-border"
        style={toComponentStyle(baseToken)}
      >
        <span className="flex items-center gap-sm font-medium">
          <Search className="size-4 shrink-0 text-on-surface-muted" />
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
      <div className="flex flex-wrap items-center gap-sm">
        <span
          className="inline-flex items-center gap-xs px-md py-xs"
          style={toComponentStyle(baseToken)}
        >
          <bdi dir="ltr" className="tabular-nums">
            [{copy.samples.sourceChipLabel}]
          </bdi>
          <bdi dir="ltr">{copy.samples.sourceChipHost}</bdi>
        </span>
      </div>
    );
  }

  if (baseName === "code-block") {
    return (
      <div
        dir="ltr"
        className="max-w-message-max-width overflow-x-auto border border-border text-start"
        style={toComponentStyle(baseToken, true)}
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
        style={toComponentStyle(baseToken)}
      >
        <div className="text-heading-md font-semibold">
          {copy.samples.sheetTitle}
        </div>
        <p className="text-on-surface-muted">{copy.samples.sheetBody}</p>
      </div>
    );
  }

  return (
    <div
      className="max-w-message-max-width border border-border"
      style={toComponentStyle(baseToken)}
    >
      <bdi dir="ltr" className="font-code">
        {baseName}
      </bdi>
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
    <section id="components" className="scroll-mt-20 space-y-xl">
      <div className="space-y-xs">
        <h2 className="font-display text-heading-lg leading-heading-lg font-semibold tracking-heading-lg text-on-surface rtl:font-display-ar rtl:text-heading-lg-ar rtl:leading-heading-lg-ar rtl:tracking-heading-lg-ar">
          {copy.heading}
        </h2>
        <p className="max-w-message-max-width text-body-md leading-body-md text-on-surface-muted rtl:text-body-md-ar rtl:leading-body-md-ar">
          {copy.description}
        </p>
      </div>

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
              <TokenSpecList spec={group.baseToken} copy={copy.props} />
            </div>
            <ComponentPreview group={group} copy={copy} />
          </article>
        ))}
      </div>
    </section>
  );
};
