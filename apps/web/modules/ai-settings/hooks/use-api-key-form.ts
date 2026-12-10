"use client";

import { useState } from "react";

import { DEFAULT_EFFORT, PROVIDERS } from "@sahm/shared";
import type { ProviderErrorCode, ProviderId } from "@sahm/shared";

import { useAiSettingsStore } from "../store/ai-settings-provider";
import { maskApiKey } from "../utils/mask-api-key.util";
import { useKeyCheck } from "./use-key-check";

interface UseApiKeyFormResult {
  providerId: ProviderId;
  apiKey: string;
  /** Whether a key is saved, for any Provider. */
  hasSavedKey: boolean;
  /** The saved key, masked, when it's the chosen Provider's. */
  maskedKey: string | undefined;
  canSave: boolean;
  isChecking: boolean;
  /** Why the last check failed. */
  errorCode: ProviderErrorCode | undefined;
  changeProvider: (providerId: ProviderId) => void;
  changeApiKey: (apiKey: string) => void;
  cancelCheck: () => void;
  /**
   * Tests the typed key and saves it if it works; with nothing typed, keeps the
   * saved one. Resolves to false if there's still something for the person to do.
   */
  save: () => Promise<boolean>;
}

/** What the person has typed into AI settings, and saving it. */
export const useApiKeyForm = (): UseApiKeyFormResult => {
  const settings = useAiSettingsStore((state) => state.settings);
  const saveSettings = useAiSettingsStore((state) => state.saveSettings);
  const savedLive = settings?.mode === "live" ? settings : null;
  const [providerId, setProviderId] = useState<ProviderId>(
    () => savedLive?.provider ?? "google",
  );
  const [apiKey, setApiKey] = useState("");
  const { isChecking, errorCode, check, cancel } = useKeyCheck();
  const isSavedProvider =
    savedLive !== null && providerId === savedLive.provider;
  const key = apiKey.trim();
  const isKeepingSavedKey = isSavedProvider && key === "";

  const changeProvider = (next: ProviderId) => {
    // A key belongs to one company, and must never be sent to another.
    cancel();
    setApiKey("");
    setProviderId(next);
  };

  const changeApiKey = (next: string) => {
    // A running check is of the key as it was, and would save that one.
    if (isChecking) {
      cancel();
    }
    setApiKey(next);
  };

  const save = async () => {
    if (isChecking) {
      return false;
    }
    if (isKeepingSavedKey) {
      return true;
    }
    if (!key || !(await check(providerId, key))) {
      return false;
    }
    saveSettings({
      mode: "live",
      provider: providerId,
      apiKey: key,
      // A Model belongs to one Provider; Effort carries over to any.
      model: isSavedProvider
        ? savedLive.model
        : PROVIDERS[providerId].defaultModelId,
      effort: savedLive?.effort ?? DEFAULT_EFFORT,
    });
    return true;
  };

  return {
    providerId,
    apiKey,
    hasSavedKey: savedLive !== null,
    maskedKey: isSavedProvider ? maskApiKey(savedLive.apiKey) : undefined,
    canSave: !isChecking && (isKeepingSavedKey || key !== ""),
    isChecking,
    errorCode,
    changeProvider,
    changeApiKey,
    cancelCheck: cancel,
    save,
  };
};
