"use client";

import { useSyncExternalStore } from "react";

const subscribe = (onChange: () => void): (() => void) => {
  if (typeof document === "undefined") {
    return () => {};
  }

  document.addEventListener("visibilitychange", onChange);
  return () => document.removeEventListener("visibilitychange", onChange);
};

const getSnapshot = (): boolean =>
  typeof document !== "undefined" && document.hidden;

const getServerSnapshot = (): boolean => false;

/** Returns whether the current tab is hidden so looping motion can pause. */
export const useDocumentHidden = (): boolean =>
  useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
