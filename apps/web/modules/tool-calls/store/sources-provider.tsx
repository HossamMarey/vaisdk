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

/** Supplies an Answer's combined Sources to inline Citation chips without changing `components`. */
export const SourcesProvider = ({
  sources,
  locale,
  children,
}: SourcesProviderProps) => {
  // As text, equal Sources are one value, so the context's value stays the same
  // object while text streams and Sources don't change.
  const sourcesKey = JSON.stringify(sources);
  const value = useMemo(
    () => ({ sources: JSON.parse(sourcesKey) as SourceLink[], locale }),
    [sourcesKey, locale],
  );

  return <SourcesContext value={value}>{children}</SourcesContext>;
};
