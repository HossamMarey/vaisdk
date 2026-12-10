/**
 * Find in the Conversation. It keeps what the find bar shows in a store, and
 * does the rest on the DOM, so a growing Answer renders the bar and nothing
 * else.
 */
import type { Chat } from "@ai-sdk/react";
import { createStore, type StoreApi } from "zustand/vanilla";

import type { ChatMessage } from "@sahm/shared";

import { FIND_RECOUNT_MS } from "../constants/chat.const";
import type { MessageFoldStore } from "../store/message-fold-store";
import type { MessageScroller } from "../types/message-scroller.interface";
import { foldSearchText } from "../utils/fold-search-text.util";
import { getMatchRanges } from "../utils/get-match-ranges.util";
import { clearHighlights, highlightMatches } from "./find-highlight.service";
import type { FollowScroll } from "./follow-scroll.service";
import { revealMatch } from "./reveal-match.service";
import {
  createConversationSearch,
  type FindMatch,
} from "./search-conversation.service";

export interface FindState {
  isOpen: boolean;
  query: string;
  matchCount: number;
  /** Which match is the current one, from 0. Unset when there are none. */
  currentIndex: number | undefined;
  /** Goes up each time the find box should take focus. */
  focusRequests: number;
}

export interface Find {
  store: StoreApi<FindState>;
  /** Opens the bar, or goes back to it. Closing returns focus to `opener`. */
  open: (opener: Element | null) => void;
  close: () => void;
  setQuery: (query: string) => void;
  /** To the next match, or the one before, wrapping around. */
  step: (direction: 1 | -1) => void;
  /** Stops everything, as when the chat screen goes away. */
  dispose: () => void;
}

interface FindOptions {
  chat: Chat<ChatMessage>;
  followScroll: FollowScroll;
  foldStore: MessageFoldStore;
  /** The element that scrolls the Conversation. */
  getArea: () => HTMLElement | null;
  getScroller: () => MessageScroller | null;
  /** Takes focus when what opened find is gone. */
  onFocusLost: () => void;
}

/** The first match in or below the view, or the very first when none is. */
const findFirstInView = (
  area: HTMLElement,
  matches: FindMatch[],
  messages: ChatMessage[],
  needle: string,
): number => {
  const { top } = area.getBoundingClientRect();
  const row = [...area.querySelectorAll<HTMLElement>("[data-message-id]")].find(
    (candidate) => candidate.getBoundingClientRect().bottom > top,
  );

  if (!row) {
    return 0;
  }
  const places = new Map(messages.map(({ id }, index) => [id, index]));
  const place = places.get(row.dataset.messageId ?? "") ?? 0;
  const ranges = getMatchRanges(row, needle);
  const found = matches.findIndex(({ messageId, ordinal }) => {
    const at = places.get(messageId) ?? 0;

    if (at !== place) {
      return at > place;
    }
    const range = ranges[ordinal];

    // Above the view, if it's drawn and ends above its top.
    return (
      !range?.getBoundingClientRect ||
      range.getBoundingClientRect().bottom > top
    );
  });

  return Math.max(found, 0);
};

export const createFind = ({
  chat,
  followScroll,
  foldStore,
  getArea,
  getScroller,
  onFocusLost,
}: FindOptions): Find => {
  const store = createStore<FindState>(() => ({
    isOpen: false,
    query: "",
    matchCount: 0,
    currentIndex: undefined,
    focusRequests: 0,
  }));
  const search = createConversationSearch();
  let needle = "";
  let matches: FindMatch[] = [];
  let current: FindMatch | undefined;
  /** Whether the person has been taken to the current match. */
  let isShown = false;
  let opener: Element | null = null;
  let stopRevealing: (() => void) | undefined;
  let stopWatching: (() => void) | undefined;
  let paintFrame: number | undefined;
  let recountTimer: ReturnType<typeof setTimeout> | undefined;

  const paint = () => {
    paintFrame = undefined;
    const area = getArea();

    if (area && store.getState().isOpen) {
      highlightMatches(area, needle, current);
    }
  };
  const paintSoon = () => {
    paintFrame ??= requestAnimationFrame(paint);
  };

  const findAll = () => {
    // Nothing to look for, so no Message needs reading.
    if (needle === "") {
      return [];
    }
    const last = chat.messages.at(-1);
    const isAnswering =
      chat.status === "submitted" || chat.status === "streaming";

    return search.find(
      chat.messages,
      needle,
      isAnswering && last?.role === "assistant" ? last.id : undefined,
    );
  };

  const publish = (index: number | undefined) => {
    current = index === undefined ? undefined : matches[index];
    store.setState({
      matchCount: matches.length,
      currentIndex: current ? index : undefined,
    });
    paintSoon();
  };

  /** Takes the person to the current match. */
  const show = () => {
    const area = getArea();
    const match = current;

    stopRevealing?.();
    if (!area || !match) {
      return;
    }
    isShown = true;
    followScroll.hold();
    if (
      chat.messages.some(
        ({ id, role }) => id === match.messageId && role === "user",
      )
    ) {
      foldStore.expand(match.messageId);
    }
    const sought = needle;

    stopRevealing = revealMatch({
      area,
      messageId: match.messageId,
      getRange: (row) => getMatchRanges(row, sought)[match.ordinal],
      scroller: getScroller(),
    });
  };

  /** Counts again after the Conversation changes, keeping the current match. */
  const recount = () => {
    recountTimer = undefined;
    const before = store.getState().currentIndex ?? 0;

    matches = findAll();
    const kept = matches.findIndex(
      ({ messageId, ordinal }) =>
        messageId === current?.messageId && ordinal === current.ordinal,
    );

    if (kept === -1) {
      isShown = false;
    }
    publish(
      matches.length === 0
        ? undefined
        : kept === -1
          ? Math.min(before, matches.length - 1)
          : kept,
    );
  };
  const recountSoon = () => {
    recountTimer ??= setTimeout(recount, FIND_RECOUNT_MS);
  };

  /** Looks for `query` from where the person is, without moving there yet. */
  const lookFor = (query: string) => {
    store.setState({ query });
    needle = foldSearchText(query).text;
    matches = findAll();
    isShown = false;
    const area = getArea();

    publish(
      matches.length > 0 && area
        ? findFirstInView(area, matches, chat.messages, needle)
        : undefined,
    );
  };

  const setQuery = (query: string) => {
    stopRevealing?.();
    lookFor(query);
    show();
  };

  /** Keeps the count and the highlights up to date while the bar is open. */
  const watch = () => {
    const unsubscribes = [
      chat["~registerMessagesCallback"](recountSoon),
      chat["~registerStatusCallback"](recountSoon),
    ];
    const area = getArea();
    // Messages are drawn as they come into view, and redrawn as they change.
    const observer = new MutationObserver(paintSoon);

    if (area) {
      observer.observe(area, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe());
      observer.disconnect();
    };
  };

  const dispose = () => {
    stopRevealing?.();
    stopWatching?.();
    stopWatching = undefined;
    clearTimeout(recountTimer);
    recountTimer = undefined;
    if (paintFrame !== undefined) {
      cancelAnimationFrame(paintFrame);
      paintFrame = undefined;
    }
    clearHighlights();
  };

  return {
    store,
    setQuery,
    dispose,
    open: (from) => {
      const { isOpen, focusRequests, query } = store.getState();

      store.setState({ isOpen: true, focusRequests: focusRequests + 1 });
      if (isOpen) {
        return;
      }
      opener = from;
      stopWatching = watch();
      // What was last looked for.
      lookFor(query);
    },
    close: () => {
      if (!store.getState().isOpen) {
        return;
      }
      dispose();
      store.setState({ isOpen: false });
      if (
        opener instanceof HTMLElement &&
        opener !== document.body &&
        opener.isConnected
      ) {
        // The person stays where find took them.
        opener.focus({ preventScroll: true });
      } else {
        onFocusLost();
      }
    },
    step: (direction) => {
      const { currentIndex } = store.getState();

      if (currentIndex === undefined) {
        return;
      }
      if (isShown) {
        publish((currentIndex + direction + matches.length) % matches.length);
      }
      show();
    },
  };
};
