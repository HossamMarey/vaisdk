"use client";

import { useId } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { isProviderId, PROVIDERS } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import { Field, FieldLabel } from "@/common/components/ui/field";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/common/components/ui/native-select";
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
    <Field className="gap-xs">
      <FieldLabel htmlFor={id} className="text-xs font-medium">
        {AI_SETTINGS_COPY[locale].providerLabel}
      </FieldLabel>
      <NativeSelect
        id={id}
        value={value}
        onChange={(event) => {
          if (isProviderId(event.target.value)) {
            onChange(event.target.value);
          }
        }}
        className="w-full *:data-[slot=native-select]:h-9 *:data-[slot=native-select]:rounded-md *:data-[slot=native-select]:bg-surface *:data-[slot=native-select]:text-base *:data-[slot=native-select]:pointer-coarse:min-h-touch-target"
      >
        {Object.entries(PROVIDERS).map(([providerId, { name }]) => (
          <NativeSelectOption key={providerId} value={providerId}>
            {name}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
};
