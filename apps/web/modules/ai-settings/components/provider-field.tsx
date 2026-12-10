"use client";

import { useId } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { isProviderId, PROVIDERS } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import type { Locale } from "@/config/locales.const";

interface ProviderFieldProps {
  locale: Locale;
  value: ProviderId;
  onChange: (provider: ProviderId) => void;
}

/** Chooses one of the Providers on the allowlist. */
export const ProviderField = ({
  locale,
  value,
  onChange,
}: ProviderFieldProps) => {
  const id = useId();

  return (
    <div className="flex flex-col gap-xs">
      <label
        htmlFor={id}
        className="font-label text-label leading-label font-medium rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
      >
        {AI_SETTINGS_COPY[locale].providerLabel}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => {
          if (isProviderId(event.target.value)) {
            onChange(event.target.value);
          }
        }}
        className="h-9 w-full rounded-md border border-border bg-surface px-md text-body-md text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      >
        {Object.entries(PROVIDERS).map(([providerId, { name }]) => (
          <option key={providerId} value={providerId}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
};
