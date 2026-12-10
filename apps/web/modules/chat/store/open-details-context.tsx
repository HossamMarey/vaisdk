"use client";

import { createContext } from "react";

import type { MessageFoldStore } from "./message-fold-store";

/**
 * Which Reasoning and Tool calls the person opened. The same kind of store as
 * the folds', but its own: opening a fold stops following, and these don't.
 */
export const OpenDetailsContext = createContext<MessageFoldStore | null>(null);
