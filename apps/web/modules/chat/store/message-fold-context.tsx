"use client";

import { createContext } from "react";

import type { MessageFoldStore } from "./message-fold-store";

export const MessageFoldContext = createContext<MessageFoldStore | null>(null);
