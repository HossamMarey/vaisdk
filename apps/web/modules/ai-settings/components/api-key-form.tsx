"use client";

import { type FormEvent, useId, useRef, useState } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { DEFAULT_EFFORT, PROVIDERS } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { useKeyCheck } from "../hooks/use-key-check";
import { useAiSettingsStore } from "../store/ai-settings-provider";
import { ProviderField } from "./provider-field";

interface ApiKeyFormProps {
  locale: Locale;
  onSaved: () => void;
}

/** Takes a Provider's API key, tests it, and saves it only if it works. */
export const ApiKeyForm = ({ locale, onSaved }: ApiKeyFormProps) => {
  const savedProviderId = useAiSettingsStore((state) =>
    state.settings?.mode === "live" ? state.settings.provider : undefined,
  );
  const [providerId, setProviderId] = useState<ProviderId>(
    savedProviderId ?? "google",
  );
  const [apiKey, setApiKey] = useState("");
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const { isChecking, errorCode, check, cancel } = useKeyCheck();
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const errorId = useId();
  const copy = AI_SETTINGS_COPY[locale];
  const provider = PROVIDERS[providerId];

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const key = apiKey.trim();

    if (!key || isChecking || !(await check(providerId, key))) {
      return;
    }
    saveSettings({
      mode: "live",
      provider: providerId,
      apiKey: key,
      model: provider.defaultModelId,
      effort: DEFAULT_EFFORT,
    });
    onSaved();
  };

  const handleProviderChange = (next: ProviderId) => {
    // A key belongs to one company, and must never be sent to another.
    cancel();
    setApiKey("");
    setProviderId(next);
  };

  const handleCancel = () => {
    cancel();
    // Cancel goes away with this, so focus needs a new home.
    inputRef.current?.focus();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-md">
      <ProviderField
        locale={locale}
        value={providerId}
        onChange={handleProviderChange}
      />
      <div className="flex flex-col gap-xs">
        <label
          htmlFor={inputId}
          className="font-label text-label leading-label font-medium rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          {copy.apiKeyLabel.replace("{provider}", provider.name)}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          type="password"
          // A key is Latin text, whatever the UI locale.
          dir="ltr"
          lang="en"
          autoComplete="off"
          spellCheck={false}
          value={apiKey}
          onChange={(event) => setApiKey(event.target.value)}
          aria-invalid={errorCode === "invalid_key"}
          aria-describedby={errorCode ? errorId : undefined}
          className="h-9 w-full rounded-md border border-border bg-surface px-md text-body-md text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none aria-invalid:border-danger"
        />
      </div>
      {errorCode ? (
        <p
          id={errorId}
          role="alert"
          className="text-body-sm leading-body-sm text-danger rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
        >
          {copy.errors[errorCode]}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center justify-end gap-sm">
        {isChecking ? (
          <>
            <p
              role="status"
              className="me-auto text-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar"
            >
              {copy.checkingLabel}
            </p>
            <Button type="button" variant="ghost" onClick={handleCancel}>
              {copy.cancelLabel}
            </Button>
          </>
        ) : null}
        <Button type="submit" disabled={isChecking || apiKey.trim() === ""}>
          {copy.saveLabel}
        </Button>
      </div>
    </form>
  );
};
