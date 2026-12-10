import { ArrowUpRight } from "lucide-react";

import { TOOL_CALLS_COPY } from "@sahm/i18n";

import type { Locale } from "@/config/locales.const";

import type { SourceLink } from "../types/tool-call.types";
import { extractSourceHost } from "../utils/format-source-count.util";

interface SourcesListProps {
  sources: readonly SourceLink[];
  locale: Locale;
}

export const SourcesList = ({ sources, locale }: SourcesListProps) => {
  if (sources.length === 0) {
    return null;
  }

  const copy = TOOL_CALLS_COPY[locale];

  return (
    <section
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      aria-label={copy.sourcesHeading}
      className="mt-lg border-t border-border pt-md text-start"
    >
      <p className="mb-sm font-label text-label leading-label font-medium text-on-surface-muted rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
        {copy.sourcesHeading}
      </p>
      <ol
        aria-label={copy.sourcesHeading}
        className="grid grid-cols-1 gap-sm sm:grid-cols-2"
      >
        {sources.map((source, index) => (
          <li key={source.id} className="min-w-0">
            <a
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-start gap-sm rounded-md border border-border bg-surface-elevated p-sm transition-colors duration-150 hover:border-primary/40 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface motion-reduce:transition-none"
            >
              <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-citation font-label text-label leading-label font-medium tabular-nums text-on-citation">
                <bdi>{index + 1}</bdi>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-label text-label leading-label font-medium text-on-surface group-hover:text-primary rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar">
                  <bdi>{source.title}</bdi>
                </span>
                <span className="block truncate font-body-sm text-body-sm leading-body-sm text-on-surface-muted">
                  <bdi>{extractSourceHost(source.url)}</bdi>
                </span>
              </span>
              <ArrowUpRight
                aria-hidden="true"
                className="size-3.5 shrink-0 text-on-surface-muted transition-colors duration-150 group-hover:text-primary rtl:-scale-x-100 motion-reduce:transition-none"
              />
            </a>
          </li>
        ))}
      </ol>
    </section>
  );
};
