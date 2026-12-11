"use client";

import {
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Globe,
  Pencil,
  Search,
  SendHorizontal,
  X,
} from "lucide-react";
import { useState } from "react";

import { tokens } from "@sahm/brand/tokens";
import { AI_SETTINGS_COPY, BRAND_GUIDE_COPY, CHAT_COPY } from "@sahm/i18n";

import { IconTooltip } from "@/common/components/features/icon-tooltip";
import { CodeBlockView } from "@/common/components/features/markdown/code-block-view";
import { LocaleProvider } from "@/common/components/providers/locale-provider";
import { Bubble, BubbleContent } from "@/common/components/ui/bubble";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/common/components/ui/dialog";
import { DirectionProvider } from "@/common/components/ui/direction";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupTextarea,
} from "@/common/components/ui/input-group";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
} from "@/common/components/ui/item";
import { Message, MessageContent } from "@/common/components/ui/message";
import { TooltipProvider } from "@/common/components/ui/tooltip";
import { cn } from "@/common/utils/cn.util";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";
import {
  SourceChip,
  SourcesProvider,
  ToolCallCard,
  type SourceLink,
} from "@/modules/tool-calls";

import type {
  ComponentGroupEntry,
  ComponentTokenSpec,
} from "../types/brand-guide.types";
import { resolveComponentTypography } from "../utils/brand-tokens.util";
import { SectionHeading } from "./section-heading";

const toDimension = (value: number | string | undefined): string | undefined =>
  typeof value === "number" ? `${value}px` : value;

const LABEL_CLASS =
  "font-label text-label leading-label rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar";

const BODY_MD_CLASS =
  "font-body-md text-body-md leading-body-md tracking-body-md rtl:font-body-md-ar rtl:text-body-md-ar rtl:leading-body-md-ar rtl:tracking-body-md-ar";

const BODY_SM_CLASS =
  "font-body-sm text-body-sm leading-body-sm rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar";

const ICON_BUTTON_CLASS =
  "rounded-md text-on-surface-muted hover:bg-surface-muted hover:text-on-surface motion-reduce:transition-none";

const buildSampleSources = (
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"]["samples"],
): readonly SourceLink[] => [
  {
    id: "brand-source-1",
    url: "https://www.w3.org/International/articles/inline-bidi-markup/",
    title: copy.sourceTitle,
    snippet: copy.sourceSnippet,
  },
  {
    id: "brand-source-2",
    url: "https://unicode.org/reports/tr9/",
    title: copy.sourceSecondTitle,
  },
];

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

interface StateCaptionProps {
  label: string;
  tokenName: string;
}

const StateCaption = ({ label, tokenName }: StateCaptionProps) => (
  <div className="flex flex-col text-body-sm rtl:text-body-sm-ar">
    <span className="font-medium text-on-surface">{label}</span>
    <bdi dir="ltr" className="font-code text-on-surface-muted">
      {tokenName}
    </bdi>
  </div>
);

interface ShowcaseProps {
  locale: Locale;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"];
}

const ComposerShowcase = ({ locale, copy }: ShowcaseProps) => {
  const [draft, setDraft] = useState("");
  const chatCopy = CHAT_COPY[locale];

  return (
    <InputGroup className="h-auto max-w-message-max-width flex-col items-stretch gap-sm rounded-xl border-border bg-surface-elevated p-lg shadow-sm transition-shadow duration-150 focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none dark:bg-surface-elevated has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated has-disabled:[&:not(:has([popover]_:disabled))]:opacity-100 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated">
      <InputGroupTextarea
        aria-label={chatCopy.composerLabel}
        placeholder={copy.samples.composerPlaceholder}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        rows={2}
        dir="auto"
        lang={locale}
        className={cn(
          "min-h-0 p-0 text-base text-on-surface placeholder:text-on-surface-muted md:text-base",
          BODY_MD_CLASS,
        )}
      />
      <InputGroupAddon
        align="block-end"
        className="cursor-auto justify-end p-0 font-normal text-on-surface select-auto"
      >
        <IconTooltip label={chatCopy.sendLabel}>
          <Button
            type="button"
            size="icon-lg"
            aria-label={chatCopy.sendLabel}
            disabled={draft.trim() === ""}
            className="rounded-full hover:bg-primary-hover active:bg-primary-pressed disabled:pointer-events-auto disabled:cursor-not-allowed motion-reduce:transition-none"
          >
            <SendHorizontal
              className="size-lg rtl:-scale-x-100"
              aria-hidden="true"
            />
          </Button>
        </IconTooltip>
      </InputGroupAddon>
    </InputGroup>
  );
};

const FindBarShowcase = ({ locale, copy }: ShowcaseProps) => {
  const [query, setQuery] = useState<string>(copy.samples.findQuery);
  const chatCopy = CHAT_COPY[locale];
  const count =
    query.trim() === ""
      ? ""
      : chatCopy.findCountLabel
          .replace("{current}", "1")
          .replace("{total}", "2");

  return (
    <div
      role="search"
      aria-label={chatCopy.findLabel}
      className="max-w-message-max-width rounded-md border border-border bg-surface-elevated px-md py-sm"
    >
      <div className="flex w-full items-center gap-xs">
        <InputGroup className="h-auto flex-1 rounded-md border-border bg-surface focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none dark:bg-surface has-[>[data-align=inline-end]]:[&>input]:pe-sm has-[>[data-align=inline-start]]:[&>input]:ps-sm">
          <InputGroupAddon>
            <Search className="size-lg" aria-hidden="true" />
          </InputGroupAddon>
          <InputGroupInput
            type="text"
            inputMode="search"
            dir="auto"
            lang={locale}
            aria-label={chatCopy.findLabel}
            placeholder={chatCopy.findPlaceholder}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-9 text-on-surface placeholder:text-on-surface-muted md:text-base pointer-coarse:h-touch-target rtl:font-body-md-ar"
          />
          <InputGroupAddon align="inline-end" className="font-normal">
            <p
              role="status"
              aria-atomic="true"
              className={cn(
                "shrink-0 text-on-surface-muted tabular-nums empty:hidden",
                LABEL_CLASS,
              )}
            >
              {count}
            </p>
          </InputGroupAddon>
        </InputGroup>
        <IconTooltip label={chatCopy.findPreviousLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={chatCopy.findPreviousLabel}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronUp className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={chatCopy.findNextLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={chatCopy.findNextLabel}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronDown className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={chatCopy.findCloseLabel}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={chatCopy.findCloseLabel}
            onClick={() => setQuery("")}
            className={ICON_BUTTON_CLASS}
          >
            <X className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
      </div>
    </div>
  );
};

const PopoverMenuShowcase = ({ locale, copy }: ShowcaseProps) => {
  const [selectedModel, setSelectedModel] = useState("active");
  const selectedLabel =
    selectedModel === "active"
      ? copy.samples.popoverItemActiveModel
      : copy.samples.popoverItemDefaultModel;

  return (
    <div className="flex flex-wrap items-center gap-lg">
      <DropdownMenu dir={LOCALE_DIRECTIONS[locale]}>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="outline"
            size="lg"
            className={cn(
              "gap-sm rounded-full bg-surface-elevated px-md text-on-surface hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted",
              LABEL_CLASS,
            )}
          >
            <span>{selectedLabel}</span>
            <ChevronDown
              className="size-md shrink-0 text-on-surface-muted"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="start"
          sideOffset={tokens.spacing.sm}
          className="w-popover-width p-sm"
        >
          <DropdownMenuLabel>
            {copy.samples.popoverSectionOptional}
          </DropdownMenuLabel>
          <DropdownMenuItem>
            <Globe
              className="size-lg shrink-0 text-on-surface-muted"
              aria-hidden="true"
            />
            <span>{copy.samples.popoverItemWebSearch}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>
            {copy.samples.popoverSectionModels}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selectedModel}
            onValueChange={setSelectedModel}
          >
            <DropdownMenuRadioItem value="default">
              {copy.samples.popoverItemDefaultModel}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="active">
              {copy.samples.popoverItemActiveModel}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

const ToolCallShowcase = ({ locale, copy }: ShowcaseProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const sources = buildSampleSources(copy.samples);

  return (
    <div className="max-w-message-max-width">
      <ToolCallCard
        status="done"
        locale={locale}
        query={copy.samples.toolCallQuery}
        sources={sources}
        isOpen={isOpen}
        onToggle={() => setIsOpen((isCurrentlyOpen) => !isCurrentlyOpen)}
      />
    </div>
  );
};

const SourceChipShowcase = ({ locale, copy }: ShowcaseProps) => {
  const sources = buildSampleSources(copy.samples);

  return (
    <SourcesProvider sources={sources} locale={locale}>
      <p
        dir="auto"
        lang={locale}
        className={cn("max-w-message-max-width text-on-surface", BODY_MD_CLASS)}
      >
        {copy.samples.sourceContextBefore}
        <SourceChip data-citation={copy.samples.sourceChipLabel}>
          {copy.samples.sourceChipLabel}
        </SourceChip>
      </p>
    </SourcesProvider>
  );
};

const SheetShowcase = ({ locale, copy }: ShowcaseProps) => {
  const aiCopy = AI_SETTINGS_COPY[locale];

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="lg"
          className={cn(
            "rounded-md bg-surface-elevated px-lg text-on-surface hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted",
            LABEL_CLASS,
          )}
        >
          {copy.samples.sheetTriggerLabel}
        </Button>
      </DialogTrigger>
      <DialogContent
        closeLabel={aiCopy.closeLabel}
        className="gap-md border border-border bg-surface-elevated p-xl text-base text-on-surface shadow-lg ring-0 sm:max-w-message-max-width"
      >
        <DialogHeader className="gap-sm">
          <DialogTitle className="pe-2xl font-display text-lg font-semibold rtl:font-display-ar">
            {copy.samples.sheetTitle}
          </DialogTitle>
          <DialogDescription>{copy.samples.sheetBody}</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
};

interface ComponentPreviewProps {
  group: ComponentGroupEntry;
  locale: Locale;
  copy: (typeof BRAND_GUIDE_COPY)[Locale]["components"];
}

const ComponentPreview = ({ group, locale, copy }: ComponentPreviewProps) => {
  const { baseName, states } = group;
  const stateLabels: Readonly<Record<string, string>> = copy.states;
  const chatCopy = CHAT_COPY[locale];

  if (baseName === "button-primary") {
    const primaryClass = cn(
      "rounded-full px-lg hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none",
      LABEL_CLASS,
    );

    return (
      <div className="flex flex-wrap gap-lg">
        <div className="flex flex-col items-start gap-sm">
          <Button type="button" size="lg" className={primaryClass}>
            {copy.samples.primaryButton}
          </Button>
          <StateCaption label={copy.states.default} tokenName={baseName} />
        </div>
        {states.map((variant) => (
          <div key={variant.name} className="flex flex-col items-start gap-sm">
            <Button
              type="button"
              size="lg"
              className={cn(
                primaryClass,
                variant.stateKey === "hover" &&
                  "bg-primary-hover hover:bg-primary-hover",
                variant.stateKey === "pressed" &&
                  "bg-primary-pressed hover:bg-primary-pressed",
              )}
            >
              {copy.samples.primaryButton}
            </Button>
            <StateCaption
              label={stateLabels[variant.stateKey] ?? variant.stateKey}
              tokenName={variant.name}
            />
          </div>
        ))}
        <div className="flex flex-col items-start gap-sm">
          <Button type="button" size="lg" disabled className={primaryClass}>
            {copy.samples.primaryButton}
          </Button>
          <StateCaption
            label={copy.states.disabled}
            tokenName={`${baseName}:disabled`}
          />
        </div>
      </div>
    );
  }

  if (baseName === "button-ghost") {
    const ghostClass = cn(
      "rounded-md px-lg text-on-surface hover:bg-surface-muted motion-reduce:transition-none",
      LABEL_CLASS,
    );

    return (
      <div className="flex flex-wrap gap-lg">
        <div className="flex flex-col items-start gap-sm">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            className={ghostClass}
          >
            {copy.samples.ghostButton}
          </Button>
          <StateCaption label={copy.states.default} tokenName={baseName} />
        </div>
        <div className="flex flex-col items-start gap-sm">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled
            className={ghostClass}
          >
            {copy.samples.ghostButton}
          </Button>
          <StateCaption
            label={copy.states.disabled}
            tokenName={`${baseName}:disabled`}
          />
        </div>
      </div>
    );
  }

  if (baseName === "message-user") {
    return (
      <Message align="end" className="max-w-message-max-width">
        <MessageContent>
          <Bubble variant="muted" align="end" className="max-w-5/6">
            <BubbleContent
              dir="auto"
              lang={locale}
              className={cn(
                "rounded-lg border-0 p-lg text-start text-on-surface",
                BODY_MD_CLASS,
              )}
            >
              {copy.samples.userMessage}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    );
  }

  if (baseName === "message-assistant") {
    return (
      <Message align="start" className="max-w-message-max-width">
        <MessageContent>
          <div
            dir="auto"
            lang={locale}
            className={cn(
              "w-full min-w-0 bg-surface py-sm text-start text-on-surface",
              BODY_MD_CLASS,
            )}
          >
            {copy.samples.assistantMessage}
          </div>
        </MessageContent>
      </Message>
    );
  }

  if (baseName === "composer") {
    return <ComposerShowcase locale={locale} copy={copy} />;
  }

  if (baseName === "queued-message") {
    return (
      <ItemGroup asChild className="max-w-message-max-width gap-xs">
        <ol aria-label={chatCopy.queuedMessagesLabel}>
          <Item
            asChild
            variant="outline"
            size="xs"
            className="flex-nowrap gap-sm rounded-md border-border bg-surface-muted py-xs ps-md pe-xs"
          >
            <li>
              <ItemContent className="min-w-0">
                <p
                  dir="auto"
                  lang={locale}
                  className={cn(
                    "line-clamp-2 text-start text-on-surface",
                    BODY_SM_CLASS,
                  )}
                >
                  {copy.samples.queuedMessage}
                </p>
              </ItemContent>
              <ItemActions className="shrink-0 gap-0">
                <IconTooltip label={chatCopy.editLabel}>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    type="button"
                    aria-label={chatCopy.editLabel}
                    className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
                  >
                    <Pencil className="size-lg" aria-hidden="true" />
                  </Button>
                </IconTooltip>
                <IconTooltip label={chatCopy.removeQueuedLabel}>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    type="button"
                    aria-label={chatCopy.removeQueuedLabel}
                    className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
                  >
                    <X className="size-lg" aria-hidden="true" />
                  </Button>
                </IconTooltip>
              </ItemActions>
            </li>
          </Item>
        </ol>
      </ItemGroup>
    );
  }

  if (baseName === "scroll-to-bottom") {
    const pillClass =
      "min-w-9 rounded-full bg-surface-elevated text-on-surface shadow-md hover:bg-surface-muted motion-reduce:transition-none dark:bg-surface-elevated dark:hover:bg-surface-muted";

    return (
      <div className="flex flex-wrap items-center gap-lg">
        <IconTooltip label={chatCopy.scrollToBottomLabel}>
          <Button
            variant="outline"
            size="lg"
            type="button"
            aria-label={chatCopy.scrollToBottomLabel}
            className={pillClass}
          >
            <ArrowDown className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <Button
          variant="outline"
          size="lg"
          type="button"
          className={cn(pillClass, "px-md", LABEL_CLASS)}
        >
          <ArrowDown className="size-lg" aria-hidden="true" />
          {chatCopy.newContentLabel}
        </Button>
      </div>
    );
  }

  if (baseName === "find-bar") {
    return <FindBarShowcase locale={locale} copy={copy} />;
  }

  if (baseName === "find-match") {
    const currentVariant = states.find(
      (variant) => variant.stateKey === "current",
    );

    return (
      <div className="max-w-message-max-width space-y-md">
        <p
          dir="auto"
          lang={locale}
          className={cn("text-on-surface", BODY_MD_CLASS)}
        >
          {copy.samples.findSentenceBefore}
          <mark className="bg-find-match text-on-find-match">
            {copy.samples.findSentenceMatch}
          </mark>
          {copy.samples.findSentenceMiddle}
          <mark className="bg-find-current text-on-find-current">
            {copy.samples.findSentenceCurrent}
          </mark>
          {copy.samples.findSentenceAfter}
        </p>
        <div className="flex flex-wrap gap-lg">
          <div className="flex flex-col items-start gap-xs">
            <mark
              className={cn(
                "bg-find-match px-sm py-xs text-on-find-match",
                BODY_SM_CLASS,
              )}
            >
              {copy.samples.findSentenceMatch}
            </mark>
            <StateCaption label={copy.states.default} tokenName={baseName} />
          </div>
          {currentVariant ? (
            <div className="flex flex-col items-start gap-xs">
              <mark
                className={cn(
                  "bg-find-current px-sm py-xs text-on-find-current",
                  BODY_SM_CLASS,
                )}
              >
                {copy.samples.findSentenceCurrent}
              </mark>
              <StateCaption
                label={
                  stateLabels[currentVariant.stateKey] ??
                  currentVariant.stateKey
                }
                tokenName={currentVariant.name}
              />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  if (baseName === "popover-menu") {
    return <PopoverMenuShowcase locale={locale} copy={copy} />;
  }

  if (baseName === "tool-call-card") {
    return <ToolCallShowcase locale={locale} copy={copy} />;
  }

  if (baseName === "source-chip") {
    return <SourceChipShowcase locale={locale} copy={copy} />;
  }

  if (baseName === "code-block") {
    return (
      <div className="max-w-message-max-width">
        <CodeBlockView
          code={copy.samples.codeBlockSnippet}
          language={copy.samples.codeBlockLanguage}
        />
      </div>
    );
  }

  if (baseName === "sheet") {
    return <SheetShowcase locale={locale} copy={copy} />;
  }

  return (
    <div className="max-w-message-max-width rounded-md border border-border bg-surface-muted p-md">
      <bdi dir="ltr" className="font-code text-on-surface">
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
    <DirectionProvider dir={LOCALE_DIRECTIONS[locale]}>
      <TooltipProvider>
        <LocaleProvider locale={locale}>
          <section
            id="components"
            className="scroll-mt-lg space-y-xl md:scroll-mt-composer-height"
          >
            <SectionHeading
              title={copy.heading}
              description={copy.description}
            />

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
        </LocaleProvider>
      </TooltipProvider>
    </DirectionProvider>
  );
};
