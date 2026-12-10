import { createContext } from "react";

import type { Locale } from "@/config/locales.const";

import type { SourceLink } from "../types/tool-call.types";

export interface SourcesContextValue {
  sources: readonly SourceLink[];
  locale: Locale;
}

export const SourcesContext = createContext<SourcesContextValue | undefined>(
  undefined,
);
