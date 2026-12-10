"use client";

import {
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  Loader2,
} from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import { AI_SETTINGS_COPY } from "@sahm/i18n";
import { DEFAULT_EFFORT, PROVIDERS, isProviderId } from "@sahm/shared";
import type { ProviderId } from "@sahm/shared";

import { Button } from "@/common/components/ui/button";
import type { Locale } from "@/config/locales.const";

import { useKeyCheck } from "../hooks/use-key-check";
import { useAiSettingsStore } from "../store/ai-settings-provider";
import { maskApiKey } from "../utils/mask-api-key.util";

const PROVIDER_IDS = Object.keys(PROVIDERS) as ProviderId[];
const DEFAULT_PROVIDER: ProviderId = PROVIDER_IDS[0] ?? "google";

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
  const settings = useAiSettingsStore((state) => state.settings);
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const savedLive = settings?.mode === "live" ? settings : null;
  const [selectedProvider, setSelectedProvider] = useState<ProviderId>(
    () => savedLive?.provider ?? DEFAULT_PROVIDER,
  );
  const [apiKey, setApiKey] = useState("");
  const [isKeyVisible, setIsKeyVisible] = useState(false);
  const { isChecking, errorCode, check, cancel } = useKeyCheck();
  const inputRef = useRef<HTMLInputElement>(null);
  const providerSelectId = useId();
  const inputId = useId();
  const errorId = useId();
  const copy = AI_SETTINGS_COPY[locale];
  const provider = PROVIDERS[selectedProvider];
  const isSavedProvider =
    savedLive !== null && selectedProvider === savedLive.provider;
  const maskedKey = isSavedProvider ? maskApiKey(savedLive.apiKey) : undefined;
  const isKeepingSavedKey = isSavedProvider && apiKey.trim() === "";

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isChecking) {
      return;
    }
    if (isKeepingSavedKey) {
      onSaved();
      return;
    }
    const key = apiKey.trim();

    if (!key || !(await check(selectedProvider, key))) {
      return;
    }
    saveSettings({
      mode: "live",
      provider: selectedProvider,
      apiKey: key,
      model: provider.defaultModelId,
      effort: DEFAULT_EFFORT,
    });
    onSaved();
  };

  const handleCancel = () => {
    cancel();
    // Cancel goes away with this, so focus needs a new home.
    inputRef.current?.focus();
  };

  const handleChooseDemo = () => {
    cancel();
    onChooseDemo();
  };

  const handleProviderChange = (nextValue: string) => {
    if (!isProviderId(nextValue)) {
      return;
    }
    cancel();
    setSelectedProvider(nextValue);
    setApiKey("");
    setIsKeyVisible(false);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-md">
      <div className="flex flex-col gap-xs">
        <label
          htmlFor={providerSelectId}
          className="font-label text-label leading-label font-medium rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
        >
          {copy.providerLabel}
        </label>
        <div className="relative">
          <select
            id={providerSelectId}
            value={selectedProvider}
            disabled={isChecking}
            onChange={(event) => handleProviderChange(event.target.value)}
            className="h-9 w-full appearance-none rounded-md border border-border bg-surface ps-md pe-2xl text-body-md text-on-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:opacity-50"
          >
            {PROVIDER_IDS.map((id) => (
              <option key={id} value={id}>
                {PROVIDERS[id].name}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute end-md top-1/2 size-lg -translate-y-1/2 text-on-surface-muted"
          />
        </div>
      </div>

      <div className="flex flex-col gap-xs">
        <div className="flex items-center justify-between gap-sm">
          <label
            htmlFor={inputId}
            className="font-label text-label leading-label font-medium rtl:font-label-ar rtl:text-label-ar rtl:leading-label-ar"
          >
            {copy.apiKeyLabel.replace("{provider}", provider.name)}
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
            ref={inputRef}
            id={inputId}
            type={isKeyVisible ? "text" : "password"}
            // A key is Latin text, whatever the UI locale.
            dir="ltr"
            lang="en"
            autoComplete="off"
            spellCheck={false}
            placeholder={maskedKey}
            value={apiKey}
            onChange={(event) => setApiKey(event.target.value)}
            aria-invalid={errorCode === "invalid_key"}
            aria-describedby={errorCode ? errorId : undefined}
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
        {maskedKey && apiKey === "" ? (
          <p className="text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
            {copy.savedKeyLabel}:{" "}
            <bdi dir="ltr" lang="en" className="font-code">
              {maskedKey}
            </bdi>
          </p>
        ) : null}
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

      <div className="flex items-start gap-sm rounded-md border border-border bg-surface-muted p-md text-body-sm leading-body-sm text-on-surface-muted rtl:font-body-sm-ar rtl:text-body-sm-ar rtl:leading-body-sm-ar">
        <Info
          aria-hidden="true"
          className="mt-xs size-lg shrink-0 text-on-surface-muted"
        />
        <p>{copy.notice}</p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-sm">
        {isChecking ? (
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
        ) : savedLive ? (
          <Button
            type="button"
            variant="destructive"
            onClick={handleChooseDemo}
            className="me-auto"
          >
            {copy.removeKeyLabel}
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            onClick={handleChooseDemo}
            className="me-auto"
          >
            {copy.tryDemoLabel}
          </Button>
        )}
        <Button
          type="submit"
          disabled={isChecking || (!isKeepingSavedKey && apiKey.trim() === "")}
        >
          {copy.saveLabel}
        </Button>
      </div>
    </form>
  );
};
