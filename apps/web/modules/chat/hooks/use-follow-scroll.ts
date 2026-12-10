"use client";

import type { Chat } from "@ai-sdk/react";
import { type RefObject, useEffect, useRef, useState } from "react";

import type { ChatMessage } from "@sahm/shared";

import {
  createFollowScroll,
  type FollowScroll,
} from "../services/follow-scroll.service";

export interface UseFollowScrollResult {
  followScroll: FollowScroll;
  /** For the element that scrolls. */
  areaRef: RefObject<HTMLDivElement | null>;
  /** For the one element inside it, which grows with the Conversation. */
  contentRef: RefObject<HTMLDivElement | null>;
}

export const useFollowScroll = (
  chat: Chat<ChatMessage>,
): UseFollowScrollResult => {
  const [followScroll] = useState(() => createFollowScroll(chat));
  const areaRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    const content = contentRef.current;

    return area && content ? followScroll.attach(area, content) : undefined;
  }, [followScroll]);

  return { followScroll, areaRef, contentRef };
};
