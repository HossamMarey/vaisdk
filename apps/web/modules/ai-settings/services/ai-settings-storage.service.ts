import type { PersistStorage } from "zustand/middleware";
import { z } from "zod";

import { aiSettingsSchema } from "./ai-settings.schema";

/** The shape `persist` writes. */
const savedSchema = z.object({
  state: z.object({
    // A choice of mode that no longer holds is dropped by itself.
    settings: aiSettingsSchema.nullable().catch(null),
    // Settings saved before the Mascot could be turned off have it on.
    mascotEnabled: z.boolean().catch(true),
  }),
  version: z.number(),
});

export type SavedAiSettings = z.infer<typeof savedSchema>["state"];

/**
 * The AI settings in localStorage. Anything unreadable counts as nothing saved.
 * Where storage is blocked or full, they live in the store until a reload.
 */
export const aiSettingsStorage: PersistStorage<SavedAiSettings> = {
  getItem: (name) => {
    try {
      const saved = window.localStorage.getItem(name);

      return savedSchema.safeParse(JSON.parse(saved ?? "null")).data ?? null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      // The store writes on every change; with no choice made, nothing is saved.
      const isNothingChosen =
        value.state.settings === null && value.state.mascotEnabled;

      // Unless something was: turning the Mascot back on has to overwrite it.
      if (isNothingChosen && window.localStorage.getItem(name) === null) {
        return;
      }
      window.localStorage.setItem(name, JSON.stringify(value));
    } catch {
      // The store still holds them.
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Nothing could have been saved.
    }
  },
};
