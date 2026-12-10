"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useStore } from "zustand";

import { createAiSettingsStore } from "./ai-settings-store";
import type { AiSettingsState, AiSettingsStore } from "./ai-settings-store";

const AiSettingsContext = createContext<AiSettingsStore | null>(null);

interface AiSettingsProviderProps {
  children: ReactNode;
}

/** Holds the AI settings, and reads the saved ones once in the browser. */
export const AiSettingsProvider = ({ children }: AiSettingsProviderProps) => {
  const [store] = useState(createAiSettingsStore);

  useEffect(() => {
    void store.persist.rehydrate();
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
