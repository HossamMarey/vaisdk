"use client";

import { useTranslations } from "next-intl";
import { Info, Loader2 } from "lucide-react";
import { type FormEvent, useRef } from "react";

import { Button } from "@/common/components/ui/button";

import { useApiKeyForm } from "../hooks/use-api-key-form";
import { ApiKeyField } from "./api-key-field";
import { ProviderField } from "./provider-field";

interface ApiKeyFormProps {
  onSaved: () => void;
  onChooseDemo: () => void;
}

/** Takes a Provider and API key, tests it, and saves it only if it works. */
export const ApiKeyForm = ({ onSaved, onChooseDemo }: ApiKeyFormProps) => {
  const form = useApiKeyForm();
  const inputRef = useRef<HTMLInputElement>(null);
  const t = useTranslations("aiSettings");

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
      <ProviderField value={form.providerId} onChange={form.changeProvider} />

      <ApiKeyField
        // A new Provider's key starts hidden again.
        key={form.providerId}
        ref={inputRef}
        providerId={form.providerId}
        value={form.apiKey}
        maskedKey={form.maskedKey}
        isInvalid={form.errorCode === "invalid_key"}
        errorMessage={
          form.errorCode ? t(`errors.${form.errorCode}`) : undefined
        }
        onChange={form.changeApiKey}
      />

      <div className="flex items-start gap-sm rounded-md border border-border bg-surface-muted p-md text-sm text-on-surface-muted">
        <Info
          aria-hidden="true"
          className="mt-xs size-lg shrink-0 text-on-surface-muted"
        />
        <p>{t("notice")}</p>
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
              <span>{t("checkingLabel")}</span>
            </p>
            <Button type="button" variant="ghost" onClick={handleCancel}>
              {t("cancelLabel")}
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant={form.hasSavedKey ? "destructive" : "ghost"}
            onClick={handleChooseDemo}
            className="me-auto"
          >
            {form.hasSavedKey ? t("removeKeyLabel") : t("tryDemoLabel")}
          </Button>
        )}
        <Button type="submit" disabled={!form.canSave}>
          {t("saveLabel")}
        </Button>
      </div>
    </form>
  );
};
