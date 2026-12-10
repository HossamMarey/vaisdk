"use client";

import type { Chat } from "@ai-sdk/react";
import { type RefObject, useEffect, useRef, useState } from "react";

import type { ChatMessage } from "@sahm/shared";

import { createFind, type Find } from "../services/find.service";
import type { FollowScroll } from "../services/follow-scroll.service";
import type { MessageFoldStore } from "../store/message-fold-store";
import type { MessageScroller } from "../types/message-scroller.interface";
import { isFindShortcut } from "../utils/is-find-shortcut.util";
import { isImeKey } from "../utils/is-ime-key.util";

interface UseFindOptions {
  chat: Chat<ChatMessage>;
  followScroll: FollowScroll;
  foldStore: MessageFoldStore;
  areaRef: RefObject<HTMLDivElement | null>;
  onFocusLost: () => void;
}

export interface UseFindResult {
  /** The screen holds it without following it, so it never renders for it. */
  find: Find;
  /** For the Conversation's list, which can scroll to a Message. */
  scrollerRef: RefObject<MessageScroller | null>;
}

const hasOpenDialog = () =>
  document.querySelector("[role=dialog], [role=alertdialog], dialog[open]") !==
  null;

/** Find in the Conversation, and its keys: Ctrl or Cmd+F, and Esc. */
export const useFind = ({
  chat,
  followScroll,
  foldStore,
  areaRef,
  onFocusLost,
}: UseFindOptions): UseFindResult => {
  const scrollerRef = useRef<MessageScroller>(null);
  const [find] = useState(() =>
    createFind({
      chat,
      followScroll,
      foldStore,
      getArea: () => areaRef.current,
      getScroller: () => scrollerRef.current,
      onFocusLost,
    }),
  );

  useEffect(() => find.dispose, [find]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { target, defaultPrevented } = event;

      if (defaultPrevented || isImeKey(event) || hasOpenDialog()) {
        return;
      }
      const bar = target instanceof Element && target.closest("[role=search]");

      if (isFindShortcut(event)) {
        // From the find box, it opens the browser's own find.
        if (bar && target instanceof HTMLInputElement) {
          return;
        }
        event.preventDefault();
        find.open(document.activeElement);
      } else if (
        event.key === "Escape" &&
        // From the bar, the Conversation, or nowhere in particular.
        (bar ||
          target === document.body ||
          (target instanceof Node && areaRef.current?.contains(target)))
      ) {
        find.close();
      }
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [find, areaRef]);

  return { find, scrollerRef };
};
