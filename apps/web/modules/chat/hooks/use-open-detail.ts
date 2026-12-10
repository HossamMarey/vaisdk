"use client";

import { useContext, useSyncExternalStore } from "react";

import { OpenDetailsContext } from "../store/open-details-context";

export interface UseOpenDetailResult {
  isOpen: boolean;
  toggle: () => void;
}

const ALWAYS_FALSE = () => false;

/**
 * Whether the person has opened one Reasoning or Tool call. It's remembered
 * outside the Message, which leaves the page when scrolled far enough away.
 */
export const useOpenDetail = (id: string): UseOpenDetailResult => {
  // Every Message is drawn by the chat screen, which provides it.
  const store = useContext(OpenDetailsContext)!;
  const isOpen = useSyncExternalStore(
    store.subscribe,
    () => store.isExpanded(id),
    ALWAYS_FALSE,
  );

  return { isOpen, toggle: () => store.toggle(id) };
};
