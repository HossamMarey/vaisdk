"use client";

import type { ReactNode } from "react";

import { MessageFoldContext } from "./message-fold-context";
import type { MessageFoldStore } from "./message-fold-store";

interface MessageFoldProviderProps {
  store: MessageFoldStore;
  children: ReactNode;
}

/** Shares the Conversation's fold store with Messages without re-rendering them. */
export const MessageFoldProvider = ({
  store,
  children,
}: MessageFoldProviderProps) => (
  <MessageFoldContext.Provider value={store}>
    {children}
  </MessageFoldContext.Provider>
);
