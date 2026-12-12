import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";

import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@/common/components/ui/item";
import { LOCALE_DIRECTIONS, type Locale } from "@/config/locales.const";

import { SAFE_SOURCE_URL } from "../constants/source.const";
import type { SourceLink } from "../types/tool-call.types";
import { extractSourceHost } from "../utils/extract-source-host.util";

interface SourcesListProps {
  sources: readonly SourceLink[];
  locale: Locale;
}

export const SourcesList = ({ sources, locale }: SourcesListProps) => {
  const t = useTranslations("toolCalls");

  if (sources.length === 0) {
    return null;
  }

  return (
    <section
      lang={locale}
      dir={LOCALE_DIRECTIONS[locale]}
      aria-label={t("sourcesHeading")}
      className="mt-lg border-t border-border pt-md text-start"
    >
      <p className="mb-sm font-label text-label leading-label font-medium text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
        {t("sourcesHeading")}
      </p>
      <ItemGroup asChild className="grid grid-cols-1 gap-sm sm:grid-cols-2">
        <ol aria-label={t("sourcesHeading")}>
          {sources.map((source, index) => {
            const isSafeUrl = SAFE_SOURCE_URL.test(source.url);
            const content = (
              <>
                <ItemMedia className="translate-y-0">
                  <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-citation font-label text-label leading-label font-medium tabular-nums text-on-citation">
                    <bdi>{index + 1}</bdi>
                  </span>
                </ItemMedia>
                <ItemContent className="min-w-0 gap-0">
                  <ItemTitle className="block w-full truncate font-label text-label leading-label font-medium text-on-surface group-hover/item:text-primary rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
                    <bdi>{source.title}</bdi>
                  </ItemTitle>
                  <ItemDescription className="line-clamp-1 truncate font-body-sm text-body-sm leading-body-sm text-on-surface-muted">
                    <bdi>{extractSourceHost(source.url)}</bdi>
                  </ItemDescription>
                </ItemContent>
                {isSafeUrl ? (
                  <ItemActions className="shrink-0">
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 shrink-0 text-on-surface-muted transition-colors duration-micro group-hover/item:text-primary motion-reduce:transition-none rtl:-scale-x-100"
                    />
                  </ItemActions>
                ) : null}
              </>
            );

            return (
              <li key={source.id} className="min-w-0">
                {isSafeUrl ? (
                  <Item
                    asChild
                    variant="outline"
                    size="xs"
                    className="h-full flex-nowrap items-start gap-sm rounded-md border-border bg-surface-elevated p-sm hover:border-primary/40 hover:bg-surface-muted focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-reduce:transition-none"
                  >
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {content}
                    </a>
                  </Item>
                ) : (
                  <Item
                    variant="outline"
                    size="xs"
                    className="h-full flex-nowrap items-start gap-sm rounded-md border-border bg-surface-elevated p-sm"
                  >
                    {content}
                  </Item>
                )}
              </li>
            );
          })}
        </ol>
      </ItemGroup>
    </section>
  );
};
