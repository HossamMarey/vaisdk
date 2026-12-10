"use client";

import { ExternalLink, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import type { Ref } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { PROVIDERS } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import { FilledCopy } from "@/common/components/features/filled-copy";
import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

interface ApiKeyFieldProps {
  ref?: Ref<HTMLInputElement>;
  locale: Locale;
  providerId: ProviderId;
  value: string;
  /** The saved key, masked, shown while nothing is typed. */
  maskedKey: string | undefined;
  isInvalid: boolean;
  /** The element that says what's wrong with the key, if something is. */
  errorId: string | undefined;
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
  errorId,
  onChange,
}: ApiKeyFieldProps) => {
  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const inputId = useId();
  const copy = AI_SETTINGS_COPY[locale];
  const provider = PROVIDERS[providerId];

  return (
    <div className="flex flex-col gap-xs">
      <div className="flex items-center justify-between gap-sm">
        <label
          htmlFor={inputId}
          className="font-label text-label leading-label font-medium rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          <FilledCopy template={copy.apiKeyLabel}>
            <bdi dir="ltr" lang="en">
              {provider.name}
            </bdi>
          </FilledCopy>
        </label>
        <a
          href={provider.keyPageUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-xs font-label text-label leading-label font-medium text-primary underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          <span>{copy.getKeyLabel}</span>
          <ExternalLink
            aria-hidden="true"
            className="size-md rtl:-scale-x-100"
          />
        </a>
      </div>
      <div className="flex h-9 w-full items-center rounded-md border border-border bg-surface focus-within:ring-2 focus-within:ring-primary has-aria-invalid:border-danger">
        <input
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
          aria-describedby={errorId}
          className="h-full min-w-0 flex-1 bg-transparent px-md text-body-md text-on-surface placeholder:text-on-surface-muted outline-none"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={isKeyVisible ? copy.hideKeyLabel : copy.showKeyLabel}
          aria-pressed={isKeyVisible}
          onClick={() => setIsKeyVisible((isVisible) => !isVisible)}
          className="me-xs rounded-sm text-on-surface-muted hover:bg-surface-muted hover:text-on-surface"
        >
          {isKeyVisible ? (
            <EyeOff className="size-lg" aria-hidden="true" />
          ) : (
            <Eye className="size-lg" aria-hidden="true" />
          )}
        </Button>
      </div>
      {maskedKey && value === "" ? (
        <p className="text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
          {copy.savedKeyLabel}:{" "}
          <bdi dir="ltr" lang="en" className="font-code">
            {maskedKey}
          </bdi>
        </p>
      ) : null}
    </div>
  );
};
