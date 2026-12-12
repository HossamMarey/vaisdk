"use client";

import { useTranslations } from "next-intl";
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
import { MESSAGES } from "@sahm/i18n";
import { detectDir, getDirLang } from "@sahm/shared";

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

type ComponentsTranslator = ReturnType<
  typeof useTranslations<"brandGuide.components">
>;

const buildSampleSources = (t: ComponentsTranslator): readonly SourceLink[] => [
  {
    id: "brand-source-1",
    url: "https://www.w3.org/International/articles/inline-bidi-markup/",
    title: t("samples.sourceTitle"),
    snippet: t("samples.sourceSnippet"),
  },
  {
    id: "brand-source-2",
    url: "https://unicode.org/reports/tr9/",
    title: t("samples.sourceSecondTitle"),
  },
];

interface TokenSpecListProps {
  spec: ComponentTokenSpec;
  locale: Locale;
  isMonospace: boolean;
  t: ComponentsTranslator;
}

const TokenSpecList = ({
  spec,
  locale,
  isMonospace,
  t,
}: TokenSpecListProps) => {
  const entries: Array<[string, string]> = [];
  if (spec.backgroundColor)
    entries.push([t("props.background"), spec.backgroundColor]);
  if (spec.textColor) entries.push([t("props.text"), spec.textColor]);
  if (spec.rounded !== undefined) {
    entries.push([t("props.radius"), toDimension(spec.rounded) ?? ""]);
  }
  if (spec.padding !== undefined) {
    entries.push([t("props.padding"), toDimension(spec.padding) ?? ""]);
  }
  if (spec.height !== undefined) {
    entries.push([t("props.height"), toDimension(spec.height) ?? ""]);
  }
  if (spec.width !== undefined) {
    entries.push([t("props.width"), toDimension(spec.width) ?? ""]);
  }

  const resolvedTypography = resolveComponentTypography(
    spec.typography,
    locale,
    tokens.typography,
    isMonospace,
  );
  if (resolvedTypography) {
    entries.push([
      t("props.typography"),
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

/** The direction most of a sample's words have, and the `lang` to match. */
const getDirProps = (text: string, locale: Locale) => {
  const dir = detectDir(text, LOCALE_DIRECTIONS[locale]);

  return { dir, lang: getDirLang(dir) };
};

interface ShowcaseProps {
  locale: Locale;
}

const ComposerShowcase = ({ locale }: ShowcaseProps) => {
  const t = useTranslations("brandGuide.components");
  const [draft, setDraft] = useState("");
  const tChat = useTranslations("chat");

  return (
    <InputGroup className="h-auto max-w-message-max-width flex-col items-stretch gap-sm rounded-xl border-border bg-surface-elevated p-lg shadow-sm transition-shadow duration-micro focus-within:border-primary focus-within:ring-3 focus-within:ring-accent motion-reduce:transition-none dark:bg-surface-elevated has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated has-disabled:[&:not(:has([popover]_:disabled))]:opacity-100 dark:has-disabled:[&:not(:has([popover]_:disabled))]:bg-surface-elevated">
      <InputGroupTextarea
        aria-label={tChat("composerLabel")}
        placeholder={t("samples.composerPlaceholder")}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        rows={2}
        {...getDirProps(draft, locale)}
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
        <IconTooltip label={tChat("sendLabel")}>
          <Button
            type="button"
            size="icon-lg"
            aria-label={tChat("sendLabel")}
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

const FindBarShowcase = ({ locale }: ShowcaseProps) => {
  const t = useTranslations("brandGuide.components");
  const [query, setQuery] = useState<string>(t("samples.findQuery"));
  const tChat = useTranslations("chat");
  const count =
    query.trim() === ""
      ? ""
      : tChat("findCountLabel", { current: 1, total: 2 });

  return (
    <div
      role="search"
      aria-label={tChat("findLabel")}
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
            {...getDirProps(query, locale)}
            aria-label={tChat("findLabel")}
            placeholder={tChat("findPlaceholder")}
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
        <IconTooltip label={tChat("findPreviousLabel")}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={tChat("findPreviousLabel")}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronUp className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={tChat("findNextLabel")}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={tChat("findNextLabel")}
            className={ICON_BUTTON_CLASS}
          >
            <ChevronDown className="size-lg" aria-hidden="true" />
          </Button>
        </IconTooltip>
        <IconTooltip label={tChat("findCloseLabel")}>
          <Button
            variant="ghost"
            size="icon-lg"
            type="button"
            aria-label={tChat("findCloseLabel")}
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

const PopoverMenuShowcase = ({ locale }: ShowcaseProps) => {
  const t = useTranslations("brandGuide.components");
  const [selectedModel, setSelectedModel] = useState("active");
  const selectedLabel =
    selectedModel === "active"
      ? t("samples.popoverItemActiveModel")
      : t("samples.popoverItemDefaultModel");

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
            {t("samples.popoverSectionOptional")}
          </DropdownMenuLabel>
          <DropdownMenuItem>
            <Globe
              className="size-lg shrink-0 text-on-surface-muted"
              aria-hidden="true"
            />
            <span>{t("samples.popoverItemWebSearch")}</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>
            {t("samples.popoverSectionModels")}
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={selectedModel}
            onValueChange={setSelectedModel}
          >
            <DropdownMenuRadioItem value="default">
              {t("samples.popoverItemDefaultModel")}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="active">
              {t("samples.popoverItemActiveModel")}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

const ToolCallShowcase = ({ locale }: ShowcaseProps) => {
  const t = useTranslations("brandGuide.components");
  const [isOpen, setIsOpen] = useState(false);
  const sources = buildSampleSources(t);

  return (
    <div className="max-w-message-max-width">
      <ToolCallCard
        status="done"
        locale={locale}
        query={t("samples.toolCallQuery")}
        sources={sources}
        isOpen={isOpen}
        onToggle={() => setIsOpen((isCurrentlyOpen) => !isCurrentlyOpen)}
      />
    </div>
  );
};

const SourceChipShowcase = ({ locale }: ShowcaseProps) => {
  const t = useTranslations("brandGuide.components");
  const sources = buildSampleSources(t);

  return (
    <SourcesProvider sources={sources} locale={locale}>
      <p
        {...getDirProps(t("samples.sourceContextBefore"), locale)}
        className={cn("max-w-message-max-width text-on-surface", BODY_MD_CLASS)}
      >
        {t("samples.sourceContextBefore")}
        <SourceChip data-citation={t("samples.sourceChipLabel")}>
          {t("samples.sourceChipLabel")}
        </SourceChip>
      </p>
    </SourcesProvider>
  );
};

const SheetShowcase = () => {
  const t = useTranslations("brandGuide.components");
  const tAi = useTranslations("aiSettings");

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
          {t("samples.sheetTriggerLabel")}
        </Button>
      </DialogTrigger>
      <DialogContent
        closeLabel={tAi("closeLabel")}
        className="gap-md border border-border bg-surface-elevated p-xl text-base text-on-surface shadow-lg ring-0 sm:max-w-message-max-width"
      >
        <DialogHeader className="gap-sm">
          <DialogTitle className="pe-2xl font-display text-lg font-semibold rtl:font-display-ar">
            {t("samples.sheetTitle")}
          </DialogTitle>
          <DialogDescription>{t("samples.sheetBody")}</DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
};

interface ComponentPreviewProps {
  group: ComponentGroupEntry;
  locale: Locale;
}

const ComponentPreview = ({ group, locale }: ComponentPreviewProps) => {
  const { baseName, states } = group;
  const t = useTranslations("brandGuide.components");
  const stateLabels: Readonly<Record<string, string>> =
    MESSAGES[locale].brandGuide.components.states;
  const tChat = useTranslations("chat");

  if (baseName === "button-primary") {
    const primaryClass = cn(
      "rounded-full px-lg hover:bg-primary-hover active:bg-primary-pressed motion-reduce:transition-none",
      LABEL_CLASS,
    );

    return (
      <div className="flex flex-wrap gap-lg">
        <div className="flex flex-col items-start gap-sm">
          <Button type="button" size="lg" className={primaryClass}>
            {t("samples.primaryButton")}
          </Button>
          <StateCaption label={t("states.default")} tokenName={baseName} />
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
              {t("samples.primaryButton")}
            </Button>
            <StateCaption
              label={stateLabels[variant.stateKey] ?? variant.stateKey}
              tokenName={variant.name}
            />
          </div>
        ))}
        <div className="flex flex-col items-start gap-sm">
          <Button type="button" size="lg" disabled className={primaryClass}>
            {t("samples.primaryButton")}
          </Button>
          <StateCaption
            label={t("states.disabled")}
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
            {t("samples.ghostButton")}
          </Button>
          <StateCaption label={t("states.default")} tokenName={baseName} />
        </div>
        <div className="flex flex-col items-start gap-sm">
          <Button
            type="button"
            variant="ghost"
            size="lg"
            disabled
            className={ghostClass}
          >
            {t("samples.ghostButton")}
          </Button>
          <StateCaption
            label={t("states.disabled")}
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
              {...getDirProps(t("samples.userMessage"), locale)}
              className={cn(
                "rounded-lg border-0 p-lg text-start text-on-surface",
                BODY_MD_CLASS,
              )}
            >
              {t("samples.userMessage")}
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
            {...getDirProps(t("samples.assistantMessage"), locale)}
            className={cn(
              "w-full min-w-0 bg-surface py-sm text-start text-on-surface",
              BODY_MD_CLASS,
            )}
          >
            {t("samples.assistantMessage")}
          </div>
        </MessageContent>
      </Message>
    );
  }

  if (baseName === "composer") {
    return <ComposerShowcase locale={locale} />;
  }

  if (baseName === "queued-message") {
    return (
      <ItemGroup asChild className="max-w-message-max-width gap-xs">
        <ol aria-label={tChat("queuedMessagesLabel")}>
          <Item
            asChild
            variant="outline"
            size="xs"
            className="flex-nowrap gap-sm rounded-md border-border bg-surface-muted py-xs ps-md pe-xs"
          >
            <li>
              <ItemContent className="min-w-0">
                <p
                  {...getDirProps(t("samples.queuedMessage"), locale)}
                  className={cn(
                    "line-clamp-2 text-start text-on-surface",
                    BODY_SM_CLASS,
                  )}
                >
                  {t("samples.queuedMessage")}
                </p>
              </ItemContent>
              <ItemActions className="shrink-0 gap-0">
                <IconTooltip label={tChat("editLabel")}>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    type="button"
                    aria-label={tChat("editLabel")}
                    className="rounded-md text-on-surface-muted hover:bg-surface hover:text-on-surface motion-reduce:transition-none"
                  >
                    <Pencil className="size-lg" aria-hidden="true" />
                  </Button>
                </IconTooltip>
                <IconTooltip label={tChat("removeQueuedLabel")}>
                  <Button
                    variant="ghost"
                    size="icon-lg"
                    type="button"
                    aria-label={tChat("removeQueuedLabel")}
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
        <IconTooltip label={tChat("scrollToBottomLabel")}>
          <Button
            variant="outline"
            size="lg"
            type="button"
            aria-label={tChat("scrollToBottomLabel")}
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
          {tChat("newContentLabel")}
        </Button>
      </div>
    );
  }

  if (baseName === "find-bar") {
    return <FindBarShowcase locale={locale} />;
  }

  if (baseName === "find-match") {
    const currentVariant = states.find(
      (variant) => variant.stateKey === "current",
    );

    return (
      <div className="max-w-message-max-width space-y-md">
        <p
          {...getDirProps(t("samples.findSentenceBefore"), locale)}
          className={cn("text-on-surface", BODY_MD_CLASS)}
        >
          {t("samples.findSentenceBefore")}
          <mark className="bg-find-match text-on-find-match">
            {t("samples.findSentenceMatch")}
          </mark>
          {t("samples.findSentenceMiddle")}
          <mark className="bg-find-current text-on-find-current">
            {t("samples.findSentenceCurrent")}
          </mark>
          {t("samples.findSentenceAfter")}
        </p>
        <div className="flex flex-wrap gap-lg">
          <div className="flex flex-col items-start gap-xs">
            <mark
              className={cn(
                "bg-find-match px-sm py-xs text-on-find-match",
                BODY_SM_CLASS,
              )}
            >
              {t("samples.findSentenceMatch")}
            </mark>
            <StateCaption label={t("states.default")} tokenName={baseName} />
          </div>
          {currentVariant ? (
            <div className="flex flex-col items-start gap-xs">
              <mark
                className={cn(
                  "bg-find-current px-sm py-xs text-on-find-current",
                  BODY_SM_CLASS,
                )}
              >
                {t("samples.findSentenceCurrent")}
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
    return <PopoverMenuShowcase locale={locale} />;
  }

  if (baseName === "tool-call-card") {
    return <ToolCallShowcase locale={locale} />;
  }

  if (baseName === "source-chip") {
    return <SourceChipShowcase locale={locale} />;
  }

  if (baseName === "code-block") {
    return (
      <div className="max-w-message-max-width">
        <CodeBlockView
          code={t("samples.codeBlockSnippet")}
          language={t("samples.codeBlockLanguage")}
        />
      </div>
    );
  }

  if (baseName === "sheet") {
    return <SheetShowcase />;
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

const ComponentsShowcaseContent = ({
  groups,
  locale,
}: ComponentsShowcaseSectionProps) => {
  const t = useTranslations("brandGuide.components");

  return (
    <section
      id="components"
      className="scroll-mt-lg space-y-xl md:scroll-mt-composer-height"
    >
      <SectionHeading title={t("heading")} description={t("description")} />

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
                t={t}
              />
            </div>
            <ComponentPreview group={group} locale={locale} />
          </article>
        ))}
      </div>
    </section>
  );
};

export const ComponentsShowcaseSection = (
  props: ComponentsShowcaseSectionProps,
) => (
  <DirectionProvider dir={LOCALE_DIRECTIONS[props.locale]}>
    <TooltipProvider>
      <LocaleProvider locale={props.locale}>
        <ComponentsShowcaseContent {...props} />
      </LocaleProvider>
    </TooltipProvider>
  </DirectionProvider>
);
