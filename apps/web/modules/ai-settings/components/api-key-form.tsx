"use client";

import { Info, Loader2 } from "lucide-react";
import { type FormEvent, useId, useRef } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { useApiKeyForm } from "../hooks/use-api-key-form";
import { ApiKeyField } from "./api-key-field";
import { ProviderField } from "./provider-field";

interface ApiKeyFormProps {
  locale: Locale;
  onSaved: () => void;
  onChooseDemo: () => void;
}

/** Takes a Provider and API key, tests it, and saves it only if it works. */
export const ApiKeyForm = ({
  locale,
  onSaved,
  onChooseDemo,
}: ApiKeyFormProps) => {
  const form = useApiKeyForm();
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const copy = AI_SETTINGS_COPY[locale];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (await form.save()) {
      onSaved();
    }
  };

  const handleCancel = () => {
    form.cancelCheck();
    // Cancel goes away with this, so focus needs a new home.
    inputRef.current?.focus();
  };

  const handleChooseDemo = () => {
    form.cancelCheck();
    onChooseDemo();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-md">
      <ProviderField
        locale={locale}
        value={form.providerId}
        onChange={form.changeProvider}
      />

      <ApiKeyField
        // A new Provider's key starts hidden again.
        key={form.providerId}
        ref={inputRef}
        locale={locale}
        providerId={form.providerId}
        value={form.apiKey}
        maskedKey={form.maskedKey}
        isInvalid={form.errorCode === "invalid_key"}
        errorId={form.errorCode ? errorId : undefined}
        onChange={form.changeApiKey}
      />

      {form.errorCode ? (
        <p
          id={errorId}
          role="alert"
          className="text-body-sm leading-body-sm text-danger rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          {copy.errors[form.errorCode]}
        </p>
      ) : null}

      <div className="flex items-start gap-sm rounded-md border border-border bg-surface-muted p-md text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
        <Info
          aria-hidden="true"
          className="mt-xs size-lg shrink-0 text-on-surface-muted"
        />
        <p>{copy.notice}</p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-sm">
        {form.isChecking ? (
          <>
            <p
              role="status"
              className="me-auto inline-flex items-center gap-xs text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
            >
              <Loader2
                aria-hidden="true"
                className="size-lg animate-spin motion-reduce:animate-none"
              />
              <span>{copy.checkingLabel}</span>
            </p>
            <Button type="button" variant="ghost" onClick={handleCancel}>
              {copy.cancelLabel}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant={form.hasSavedKey ? "destructive" : "ghost"}
            onClick={handleChooseDemo}
            className="me-auto"
          >
            {form.hasSavedKey ? copy.removeKeyLabel : copy.tryDemoLabel}
          </Button>
        )}
        <Button type="submit" disabled={!form.canSave}>
          {copy.saveLabel}
        </Button>
      </div>
    </form>
  );
};
