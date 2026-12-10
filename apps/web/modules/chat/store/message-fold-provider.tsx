"use client";

import type { ReactNode } from "react";

import { MessageFoldContext } from "./message-fold-context";
import type { MessageFoldStore } from "./message-fold-store";
import { OpenDetailsContext } from "./open-details-context";

interface MessageFoldProviderProps {
  store: MessageFoldStore;
  /** Remembers the opened Reasoning and Tool calls. */
  detailsStore: MessageFoldStore;
  children: ReactNode;
}

/** Shares what the person has opened with Messages without re-rendering them. */
export const MessageFoldProvider = ({
  store,
  detailsStore,
  children,
}: MessageFoldProviderProps) => (
  <MessageFoldContext.Provider value={store}>
    <OpenDetailsContext.Provider value={detailsStore}>
      {children}
    </OpenDetailsContext.Provider>
  </MessageFoldContext.Provider>
);
