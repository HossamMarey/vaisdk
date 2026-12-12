import type { Messages } from "@sahm/i18n";

declare module "next-intl" {
  interface AppConfig {
    /** Typed keys: a missing or misspelled message key fails typecheck. */
    Messages: Messages;
  }
}
