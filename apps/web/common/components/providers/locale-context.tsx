"use client";

import { createContext } from "react";

import type { Locale } from "@/config/locales.const";

export const LocaleContext = createContext<Locale>("en");
