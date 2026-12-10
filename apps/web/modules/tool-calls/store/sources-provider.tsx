"use client";

import { useMemo, type ReactNode } from "react";

import type { Locale } from "@/config/locales.const";

import type { SourceLink } from "../types/tool-call.types";
import { SourcesContext } from "./sources-context";

interface SourcesProviderProps {
  sources: readonly SourceLink[];
  locale: Locale;
  children: ReactNode;
}

const getSourcesKey = (sources: readonly SourceLink[]): string =>
  sources
    .map(
      (source) =>
        `${source.id}\0${source.url}\0${source.title}\0${source.snippet ?? ""}`,
    )
    .join("\n");

/** Supplies an Answer's combined Sources to inline Citation chips without changing `components`. */
export const SourcesProvider = ({
  sources,
  locale,
  children,
}: SourcesProviderProps) => {
  const sourcesKey = getSourcesKey(sources);
  // Keep the context value stable while text streams and Sources don't change.
  const value = useMemo(() => ({ sources, locale }), [sourcesKey, locale]);

  return <SourcesContext value={value}>{children}</SourcesContext>;
};
