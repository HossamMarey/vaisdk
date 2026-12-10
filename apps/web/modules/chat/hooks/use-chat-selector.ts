"use client";

import type { Chat } from "@ai-sdk/react";
import { useEffect, useLayoutEffect, useReducer, useRef } from "react";

import type { ChatMessage } from "@sahm/shared";

/**
 * One thing about the Conversation. The component renders only when that
 * changes, unlike with `useChat`, which renders its caller for every token.
 *
 * `select` has to give the same value until something changes: one that
 * `Object.is` can compare, or an array wrapped in `useShallow`.
 *
 * A change is an ordinary state update, so that React can batch the tokens of
 * a burst into one render. `useSyncExternalStore` would render each of them.
 */
export const useChatSelector = <Selected>(
  chat: Chat<ChatMessage>,
  select: (chat: Chat<ChatMessage>) => Selected,
): Selected => {
  const [, renderAgain] = useReducer((count: number) => count + 1, 0);
  const selected = select(chat);
  const rendered = useRef({ select, selected });

  useLayoutEffect(() => {
    rendered.current = { select, selected };
  });

  useEffect(() => {
    const renderIfChanged = () => {
      const { current } = rendered;

      if (!Object.is(current.select(chat), current.selected)) {
        renderAgain();
      }
    };
    // What `useChat` itself listens with.
    const unsubscribes = [
      chat["~registerMessagesCallback"](renderIfChanged),
      chat["~registerStatusCallback"](renderIfChanged),
      chat["~registerErrorCallback"](renderIfChanged),
    ];
    // Something may have changed between rendering and listening.
    renderIfChanged();

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, [chat]);

  return selected;
};
