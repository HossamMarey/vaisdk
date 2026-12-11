"use client";

import { ExternalLink, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import type { Ref } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { PROVIDERS } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import { FilledCopy } from "@/common/components/features/filled-copy";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/common/components/ui/field";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/common/components/ui/input-group";
import type { Locale } from "@/config/locales.const";

interface ApiKeyFieldProps {
  ref?: Ref<HTMLInputElement>;
  locale: Locale;
  providerId: ProviderId;
  value: string;
  /** The saved key, masked, shown while nothing is typed. */
  maskedKey: string | undefined;
  isInvalid: boolean;
  /** What's wrong with the key, if something is. */
  errorMessage: string | undefined;
  onChange: (value: string) => void;
}

/** Where the Provider's API key is typed, hidden unless asked to show it. */
export const ApiKeyField = ({
  ref,
  locale,
  providerId,
  value,
  maskedKey,
  isInvalid,
  errorMessage,
  onChange,
}: ApiKeyFieldProps) => {
  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const inputId = useId();
  const errorId = useId();
  const copy = AI_SETTINGS_COPY[locale];
  const provider = PROVIDERS[providerId];

  return (
    <Field data-invalid={isInvalid || undefined} className="gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <FieldLabel htmlFor={inputId} className="inline text-xs font-medium">
          <FilledCopy template={copy.apiKeyLabel}>
            <bdi dir="ltr" lang="en">
              {provider.name}
            </bdi>
          </FilledCopy>
        </FieldLabel>
        <a
          href={provider.keyPageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-xs text-xs font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
        >
          <span>{copy.getKeyLabel}</span>
          <ExternalLink
            aria-hidden="true"
            className="size-md rtl:-scale-x-100"
          />
        </a>
      </div>
      <InputGroup className="h-9 rounded-md bg-surface pointer-coarse:h-auto pointer-coarse:min-h-touch-target">
        <InputGroupInput
          ref={ref}
          id={inputId}
          type={isKeyVisible ? "text" : "password"}
          // A key is Latin text, whatever the UI locale.
          dir="ltr"
          lang="en"
          autoComplete="off"
          spellCheck={false}
          placeholder={maskedKey}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={isInvalid}
          aria-describedby={errorMessage ? errorId : undefined}
          className="text-base md:text-base"
        />
        <InputGroupAddon align="inline-end" className="py-0">
          <InputGroupButton
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={isKeyVisible ? copy.hideKeyLabel : copy.showKeyLabel}
            aria-pressed={isKeyVisible}
            onClick={() => setIsKeyVisible((isVisible) => !isVisible)}
          >
            {isKeyVisible ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {maskedKey && value === "" ? (
        <FieldDescription>
          {copy.savedKeyLabel}:{" "}
          <bdi dir="ltr" lang="en" className="font-code">
            {maskedKey}
          </bdi>
        </FieldDescription>
      ) : null}
      <FieldError id={errorId}>{errorMessage}</FieldError>
    </Field>
  );
};
