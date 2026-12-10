"use client";

import { useContext } from "react";

import { LocaleContext } from "@/common/components/providers/locale-context";
import type { Locale } from "@/config/locales.const";

export const useLocale = (): Locale => useContext(LocaleContext);
