import { createStore } from "zustand/vanilla";
import { persist } from "zustand/middleware";

import { findModel } from "@sahm/shared";
import type { Effort } from "@sahm/shared";

import { AI_SETTINGS_STORAGE_KEY } from "../constants/ai-settings-storage.const";
import type { AiSettings } from "../services/ai-settings.schema";
import { aiSettingsStorage } from "../services/ai-settings-storage.service";
import type { SavedAiSettings } from "../services/ai-settings-storage.service";

export interface AiSettingsState {
  /** `null` until the person has chosen a mode, or if what's saved is broken. */
  settings: AiSettings | null;
  /** False until the saved settings are read, which only the browser can do. */
  isLoaded: boolean;
  isDialogOpen: boolean;
  isModelPickerOpen: boolean;
  /** Whether the Mascot is shown. It's kept whichever mode is chosen. */
  // eslint-disable-next-line @typescript-eslint/naming-convention -- the saved key's name
  mascotEnabled: boolean;
  saveSettings: (settings: AiSettings) => void;
  setModel: (model: string) => void;
  setEffort: (effort: Effort) => void;
  setIsDialogOpen: (isDialogOpen: boolean) => void;
  setIsModelPickerOpen: (isModelPickerOpen: boolean) => void;
  setMascotEnabled: (isEnabled: boolean) => void;
}

/**
 * A store of the AI settings, saved in the browser. It reads them only when
 * told to (`persist.rehydrate()`), so the first render matches the server's.
 */
export const createAiSettingsStore = () =>
  createStore<AiSettingsState>()(
    persist(
      (set) => ({
        settings: null,
        isLoaded: false,
        isDialogOpen: false,
        isModelPickerOpen: false,
        mascotEnabled: true,
        saveSettings: (settings) => set({ settings }),
        setModel: (model) =>
          set((state) => {
            if (
              state.settings?.mode !== "live" ||
              findModel(state.settings.provider, model) === undefined
            ) {
              return state;
            }
            return { settings: { ...state.settings, model } };
          }),
        setEffort: (effort) =>
          set((state) => {
            if (state.settings?.mode !== "live") {
              return state;
            }
            return { settings: { ...state.settings, effort } };
          }),
        setIsDialogOpen: (isDialogOpen) => set({ isDialogOpen }),
        setIsModelPickerOpen: (isModelPickerOpen) => set({ isModelPickerOpen }),
        setMascotEnabled: (isEnabled) => set({ mascotEnabled: isEnabled }),
      }),
      {
        name: AI_SETTINGS_STORAGE_KEY,
        storage: aiSettingsStorage,
        skipHydration: true,
        partialize: ({ settings, mascotEnabled }): SavedAiSettings => ({
          settings,
          mascotEnabled,
        }),
        merge: (saved, current) => {
          const next = saved as SavedAiSettings | undefined;
          const nextSettings = next?.settings ?? null;

          return {
            ...current,
            mascotEnabled: next?.mascotEnabled ?? true,
            settings: nextSettings,
            isLoaded: true,
            isDialogOpen: nextSettings === null,
          };
        },
      },
    ),
  );

export type AiSettingsStore = ReturnType<typeof createAiSettingsStore>;
