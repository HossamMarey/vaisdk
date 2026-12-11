"use client";

import {
  defaultRangeExtractor,
  measureElement,
  useVirtualizer,
  type Range,
} from "@tanstack/react-virtual";
import {
  type Ref,
  useCallback,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

import {
  ESTIMATED_MESSAGE_PX,
  MESSAGE_OVERSCAN,
} from "../constants/chat.const";
import type { FollowScroll } from "../services/follow-scroll.service";
import type { MessageScroller } from "../types/message-scroller.interface";

/** A Message to draw, and the room to leave for the ones around it. */
export interface MessageRow {
  id: string;
  /** Its place in the Conversation, from 0. */
  index: number;
  ref: Ref<HTMLDivElement>;
  /** The height of the Messages left out just above it. */
  spaceBefore: number;
  /** The same below it, for the last Message the virtualiser draws. */
  spaceAfter: number;
}

export interface UseVirtualMessagesResult {
  /** For the element that holds the rows, inside `[data-scroll-area]`. */
  listRef: Ref<HTMLDivElement>;
  rows: MessageRow[];
}

/**
 * Which Messages to draw: those near the view, the one with keyboard focus, and
 * always the last one. The virtualiser holds all but the last, which is the one
 * that grows while it streams, so following it costs the virtualiser nothing.
 *
 * The rows stay in the page's flow, with margins standing in for the Messages
 * left out. So a Message that changes height moves the ones below it at once,
 * and one that stops being the last stays the same element.
 */
export const useVirtualMessages = (
  ids: string[],
  followScroll: FollowScroll,
  scrollerRef?: Ref<MessageScroller>,
): UseVirtualMessagesResult => {
  const listRef = useRef<HTMLDivElement>(null);
  const lastRef = useRef<HTMLDivElement>(null);
  /** How far down the scroll area's content the list starts. */
  const [scrollMargin, setScrollMargin] = useState(0);
  const lastId = ids.at(-1);
  const count = Math.max(ids.length - 1, 0);

  const getScrollElement = () =>
    listRef.current?.closest<HTMLElement>("[data-scroll-area]") ?? null;

  const virtualizer = useVirtualizer<HTMLElement, HTMLDivElement>({
    count,
    getScrollElement,
    getItemKey: useCallback((index: number) => ids[index]!, [ids]),
    estimateSize: (index) => {
      const last = lastRef.current;

      // The one that was last until now moves in with the height it has. This
      // is asked before React moves it, so its element still says.
      return last && last.dataset.messageId === ids[index]
        ? last.offsetHeight
        : ESTIMATED_MESSAGE_PX;
    },
    // A row just given to the virtualiser is read from the page. It would
    // otherwise use the height it remembers, which is out of date for a
    // Message that has been edited while it was the last one.
    measureElement: (element, entry, instance) =>
      entry ? measureElement(element, entry, instance) : element.offsetHeight,
    overscan: MESSAGE_OVERSCAN,
    scrollMargin,
    // The Conversation opens at its end.
    initialOffset: () => Number.MAX_SAFE_INTEGER,
    rangeExtractor: (range: Range) => {
      const indexes = new Set(defaultRangeExtractor(range));
      const focused = listRef.current?.querySelector<HTMLElement>(
        ":scope > [data-message-id]:focus-within",
      );

      if (focused) {
        const index = Number(focused.dataset.index);

        // Its neighbours too, so Tab goes on to the next Message.
        for (const near of [index - 1, index, index + 1]) {
          if (near >= 0 && near < range.count) {
            indexes.add(near);
          }
        }
      }

      return [...indexes].sort((first, second) => first - second);
    },
  });

  useLayoutEffect(() => {
    const list = listRef.current;
    const area = list?.closest<HTMLElement>("[data-scroll-area]");

    if (list && area) {
      setScrollMargin(
        list.getBoundingClientRect().top -
          area.getBoundingClientRect().top +
          area.scrollTop,
      );
    }
  }, []);

  useLayoutEffect(() => {
    // Keeps what's in view where it is when a Message above it changes height.
    virtualizer.shouldAdjustScrollPositionOnItemSizeChange = (
      item,
      _delta,
      instance,
    ) => {
      // Follow-scroll decides the position then. A correction would be made
      // from where the view was before it moved, or stop its smooth scroll.
      if (followScroll.isFollowing()) {
        return false;
      }
      const top = instance.scrollOffset ?? 0;

      // Entirely above the view, or reaching into it and only now measured.
      return (
        item.end <= top ||
        (item.start < top && !instance.itemSizeCache.has(item.key))
      );
    };
  }, [virtualizer, followScroll]);

  useImperativeHandle(
    scrollerRef,
    () => ({
      scrollToMessage: (id) => {
        const index = ids.indexOf(id);

        // The last Message isn't in the virtualiser, and is always drawn.
        if (index === count) {
          lastRef.current?.scrollIntoView({ block: "nearest" });
        } else if (index !== -1) {
          virtualizer.scrollToIndex(index, { align: "center" });
        }
      },
      stop: () => virtualizer.cancelScroll(),
    }),
    [ids, count, virtualizer],
  );

  const items = virtualizer.getVirtualItems();
  const end = scrollMargin + virtualizer.getTotalSize();
  const rows = items.map((item, position): MessageRow => {
    const drawnUpTo = items[position - 1]?.end ?? scrollMargin;

    return {
      id: ids[item.index]!,
      index: item.index,
      ref: virtualizer.measureElement,
      spaceBefore: item.start - drawnUpTo,
      spaceAfter: position === items.length - 1 ? end - item.end : 0,
    };
  });

  if (lastId !== undefined) {
    rows.push({
      id: lastId,
      index: count,
      ref: lastRef,
      spaceBefore: 0,
      spaceAfter: 0,
    });
  }

  return { listRef, rows };
};
