import {
  createTranslator,
  type NamespaceKeys,
  type NestedKeyOf,
} from "next-intl";

import { MESSAGES, type Messages } from "@sahm/i18n";

import { INTL_LOCALES, type Locale } from "@/config/locales.const";

export type MessageNamespace = NamespaceKeys<Messages, NestedKeyOf<Messages>>;

/**
 * A `t` for one namespace of the catalogue, for Server Components, where
 * `useTranslations` isn't available because `next-intl` runs without its
 * middleware and request config (see DECISIONS.md).
 */
export const getTranslator = <Namespace extends MessageNamespace>(
  locale: Locale,
  namespace: Namespace,
) =>
  createTranslator({
    locale: INTL_LOCALES[locale],
    messages: MESSAGES[locale],
    namespace,
  });

export type Translator<Namespace extends MessageNamespace> = ReturnType<
  typeof getTranslator<Namespace>
>;
