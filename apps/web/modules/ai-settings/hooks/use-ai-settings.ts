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
  /**
   * Whether to show the Mascot. On until `isLoaded`, as in the server's HTML;
   * CSS keeps one that was turned off out of sight until then.
   */
  // eslint-disable-next-line @typescript-eslint/naming-convention -- the saved key's name
  mascotEnabled: boolean;
  /** The settings right now, for code that runs outside a render. */
  getSettings: () => AiSettings | null;
  openDialog: () => void;
  openModelPicker: () => void;
}

export const useAiSettings = (): UseAiSettingsResult => {
  const store = useAiSettingsStoreApi();
  const settings = useAiSettingsStore((state) => state.settings);
  const isLoaded = useAiSettingsStore((state) => state.isLoaded);
  const isMascotEnabled = useAiSettingsStore((state) => state.mascotEnabled);
  const getSettings = useCallback(() => store.getState().settings, [store]);
  const openDialog = useCallback(
    () => store.getState().setIsDialogOpen(true),
    [store],
  );
  const openModelPicker = useCallback(
    () => store.getState().setIsModelPickerOpen(true),
    [store],
  );

  return {
    settings,
    isLoaded,
    mascotEnabled: isMascotEnabled,
    getSettings,
    openDialog,
    openModelPicker,
  };
};
