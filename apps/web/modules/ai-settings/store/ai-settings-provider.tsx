"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useStore } from "zustand";

import { MASCOT_OFF_ATTRIBUTE } from "../constants/mascot-preference.const";
import { createAiSettingsStore } from "./ai-settings-store";
import type { AiSettingsState, AiSettingsStore } from "./ai-settings-store";

const AiSettingsContext = createContext<AiSettingsStore | null>(null);

interface AiSettingsProviderProps {
  children: ReactNode;
}

/**
 * Holds the AI settings, and reads the saved ones once in the browser. From
 * then on it keeps `<html>`'s Mascot mark, first set in <head>, in step.
 */
export const AiSettingsProvider = ({ children }: AiSettingsProviderProps) => {
  const [store] = useState(createAiSettingsStore);

  useEffect(() => {
    const unsubscribe = store.subscribe(({ isLoaded, mascotEnabled }) => {
      if (isLoaded) {
        document.documentElement.toggleAttribute(
          MASCOT_OFF_ATTRIBUTE,
          !mascotEnabled,
        );
      }
    });
    void store.persist.rehydrate();

    return unsubscribe;
  }, [store]);

  return <AiSettingsContext value={store}>{children}</AiSettingsContext>;
};

export const useAiSettingsStoreApi = (): AiSettingsStore => {
  const store = useContext(AiSettingsContext);

  if (!store) {
    throw new Error("Wrap this in an AiSettingsProvider");
  }
  return store;
};

export const useAiSettingsStore = <T,>(
  select: (state: AiSettingsState) => T,
): T => useStore(useAiSettingsStoreApi(), select);
