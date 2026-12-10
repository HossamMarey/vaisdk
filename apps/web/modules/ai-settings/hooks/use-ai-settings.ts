"use client";

import { useCallback } from "react";

import type { AiSettings } from "../services/ai-settings.schema";
import {
  useAiSettingsStore,
  useAiSettingsStoreApi,
} from "../store/ai-settings-provider";

interface UseAiSettingsResult {
  /** `null` until the person has chosen a mode. Check `isLoaded` first. */
  settings: AiSettings | null;
  /** False until the saved settings are read, as on the server. */
  isLoaded: boolean;
  /** The settings right now, for code that runs outside a render. */
  getSettings: () => AiSettings | null;
  openDialog: () => void;
  openModelPicker: () => void;
}

export const useAiSettings = (): UseAiSettingsResult => {
  const store = useAiSettingsStoreApi();
  const settings = useAiSettingsStore((state) => state.settings);
  const isLoaded = useAiSettingsStore((state) => state.isLoaded);
  const getSettings = useCallback(() => store.getState().settings, [store]);
  const openDialog = useCallback(
    () => store.getState().setIsDialogOpen(true),
    [store],
  );
  const openModelPicker = useCallback(
    () => store.getState().setIsModelPickerOpen(true),
    [store],
  );

  return { settings, isLoaded, getSettings, openDialog, openModelPicker };
};
