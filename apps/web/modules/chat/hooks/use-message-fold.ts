"use client";

import { useContext, useState, useSyncExternalStore } from "react";

import { MessageFoldContext } from "../store/message-fold-context";

export interface UseMessageFoldResult {
  isExpanded: boolean;
  expand: () => void;
  toggle: () => void;
}

const NOOP_SUBSCRIBE = () => () => {};
const ALWAYS_FALSE = () => false;

/**
 * Reads and updates whether one user Message is unfolded. Uses the
 * Conversation's store when present (so state survives unmounting), and falls
 * back to local state when rendered standalone.
 */
export const useMessageFold = (messageId: string): UseMessageFoldResult => {
  const store = useContext(MessageFoldContext);
  const [isLocallyExpanded, setIsLocallyExpanded] = useState(false);

  const isStoreExpanded = useSyncExternalStore(
    store ? store.subscribe : NOOP_SUBSCRIBE,
    store ? () => store.isExpanded(messageId) : ALWAYS_FALSE,
    ALWAYS_FALSE,
  );

  if (!store) {
    return {
      isExpanded: isLocallyExpanded,
      expand: () => setIsLocallyExpanded(true),
      toggle: () => setIsLocallyExpanded((isOpen) => !isOpen),
    };
  }

  return {
    isExpanded: isStoreExpanded,
    expand: () => store.expand(messageId),
    toggle: () => store.toggle(messageId),
  };
};
