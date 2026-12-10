import { createStore } from "zustand/vanilla";
import { persist } from "zustand/middleware";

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
  saveSettings: (settings: AiSettings) => void;
  setIsDialogOpen: (isDialogOpen: boolean) => void;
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
        saveSettings: (settings) => set({ settings }),
        setIsDialogOpen: (isDialogOpen) => set({ isDialogOpen }),
      }),
      {
        name: AI_SETTINGS_STORAGE_KEY,
        storage: aiSettingsStorage,
        skipHydration: true,
        partialize: ({ settings }): SavedAiSettings => ({ settings }),
        merge: (saved, current) => {
          const nextSettings =
            (saved as SavedAiSettings | undefined)?.settings ?? null;

          return {
            ...current,
            settings: nextSettings,
            isLoaded: true,
            isDialogOpen: nextSettings === null,
          };
        },
      },
    ),
  );

export type AiSettingsStore = ReturnType<typeof createAiSettingsStore>;
