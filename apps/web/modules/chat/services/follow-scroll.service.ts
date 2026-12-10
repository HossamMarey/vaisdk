/**
 * Follow-scroll: keeps the newest text in view while the Conversation grows,
 * until the person scrolls away. It works on the DOM directly and keeps what
 * the screen shows in a store, so a growing Answer renders nothing else.
 */
import type { Chat } from "@ai-sdk/react";
import { createStore, type StoreApi } from "zustand/vanilla";

import type { ChatMessage } from "@sahm/shared";

import { AT_BOTTOM_PX, SWIPE_MIN_PX } from "../constants/chat.const";
import { canScrollUpWithin } from "../utils/can-scroll-up-within.util";
import { getScrollKeyDirection } from "../utils/get-scroll-key-direction.util";

export interface FollowScrollState {
  /** Released, with newer text below the view. */
  isAway: boolean;
  /** Something has arrived since following was released. */
  hasNewContent: boolean;
}

export interface FollowScroll {
  store: StoreApi<FollowScrollState>;
  /**
   * Starts following inside `area`, whose scrolled content is `content`.
   * Returns what stops it.
   */
  attach: (area: HTMLElement, content: HTMLElement) => () => void;
  /** Stops following: the person moved up, or was taken somewhere else. */
  release: () => void;
  /**
   * Follows again, from the bottom. It moves there at once, or smoothly for a
   * person who asked to be taken there and hasn't asked for less motion.
   */
  resume: (options?: { isSmooth?: boolean }) => void;
}

const getDistanceFromBottom = (area: HTMLElement) =>
  area.scrollHeight - area.clientHeight - area.scrollTop;

const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const createFollowScroll = (chat: Chat<ChatMessage>): FollowScroll => {
  const store = createStore<FollowScrollState>(() => ({
    isAway: false,
    hasNewContent: false,
  }));
  let scrollArea: HTMLElement | undefined;
  let isFollowing = true;
  /** Set while a smooth scroll is on its way to the bottom: where it aims. */
  let returningTo: number | undefined;

  const showWhetherAway = () => {
    store.setState({
      isAway:
        !isFollowing &&
        scrollArea !== undefined &&
        getDistanceFromBottom(scrollArea) > AT_BOTTOM_PX,
    });
  };
  const moveToBottom = () => {
    returningTo = undefined;
    if (scrollArea) {
      scrollArea.scrollTop = scrollArea.scrollHeight;
    }
  };
  const release = () => {
    isFollowing = false;
    returningTo = undefined;
    showWhetherAway();
  };
  const resume: FollowScroll["resume"] = ({ isSmooth = false } = {}) => {
    isFollowing = true;
    store.setState({ isAway: false, hasNewContent: false });
    if (
      !scrollArea ||
      !isSmooth ||
      prefersReducedMotion() ||
      getDistanceFromBottom(scrollArea) < 1
    ) {
      moveToBottom();
      return;
    }
    returningTo = scrollArea.scrollHeight - scrollArea.clientHeight;
    scrollArea.scrollTo({ top: returningTo, behavior: "smooth" });
  };

  const attach: FollowScroll["attach"] = (area, content) => {
    scrollArea = area;
    /** Where the view was last, to tell which way a scroll went. */
    let lastTop = area.scrollTop;
    /** While the mouse is down, as it is when dragging the scrollbar. */
    let isMouseDown = false;
    /** Where the finger was, while one is on the Conversation. */
    let finger: { x: number; y: number } | undefined;
    const listeners = new AbortController();
    const { signal } = listeners;
    const keepAtBottom = () => {
      moveToBottom();
      // So that a scroll up straight after this isn't taken for one down.
      lastTop = area.scrollTop;
    };
    /** The person moved up from `target`, if that moves the Conversation. */
    const moveUp = (target: EventTarget | null) => {
      if (area.scrollTop > 0 && !canScrollUpWithin(target, area)) {
        release();
      }
    };
    /** The person moved down, which cuts short a smooth scroll of ours. */
    const moveDown = () => {
      returningTo = undefined;
      // Already at the bottom, so no scroll will follow to say so.
      if (!isFollowing && getDistanceFromBottom(area) <= AT_BOTTOM_PX) {
        resume();
      }
    };

    area.addEventListener(
      "wheel",
      ({ deltaX, deltaY, ctrlKey, shiftKey, target }) => {
        // Ctrl zooms and Shift turns the wheel sideways.
        if (ctrlKey || shiftKey || Math.abs(deltaY) <= Math.abs(deltaX)) {
          return;
        }
        if (deltaY < 0) {
          moveUp(target);
        } else {
          moveDown();
        }
      },
      { passive: true, signal },
    );
    area.addEventListener(
      "touchstart",
      ({ touches: [touch] }) => {
        returningTo = undefined;
        finger = touch && { x: touch.clientX, y: touch.clientY };
      },
      { passive: true, signal },
    );
    area.addEventListener(
      "touchmove",
      ({ touches: [touch], target }) => {
        if (!touch || !finger) {
          return;
        }
        const x = touch.clientX - finger.x;
        const y = touch.clientY - finger.y;

        if (Math.max(Math.abs(x), Math.abs(y)) < SWIPE_MIN_PX) {
          return;
        }
        finger = { x: touch.clientX, y: touch.clientY };
        // Sideways is for a table or a code block.
        if (Math.abs(y) <= Math.abs(x)) {
          return;
        }
        // A finger moving down pulls earlier text into view.
        if (y > 0) {
          moveUp(target);
        } else {
          moveDown();
        }
      },
      { passive: true, signal },
    );
    // Keys scroll the Conversation from inside it, or when nothing has focus.
    document.addEventListener(
      "keydown",
      (event) => {
        const { target, defaultPrevented } = event;

        if (event.key === "Tab") {
          const top = area.scrollTop;
          // Focus moving back to something earlier scrolls up to show it.
          requestAnimationFrame(() => {
            if (
              area.scrollTop < top &&
              getDistanceFromBottom(area) > AT_BOTTOM_PX
            ) {
              release();
            }
          });
          return;
        }
        if (
          defaultPrevented ||
          !(target instanceof Element) ||
          (target !== document.body && !area.contains(target))
        ) {
          return;
        }
        const direction = getScrollKeyDirection(event, target);

        if (direction === "up") {
          moveUp(target);
        } else if (direction === "down") {
          moveDown();
        }
      },
      { signal },
    );
    area.addEventListener(
      "pointerdown",
      ({ pointerType }) => {
        // A finger is handled by the touch events.
        if (pointerType !== "touch") {
          isMouseDown = true;
          returningTo = undefined;
        }
      },
      { signal },
    );
    for (const type of ["pointerup", "pointercancel"] as const) {
      window.addEventListener(
        type,
        () => {
          isMouseDown = false;
        },
        { signal },
      );
    }
    area.addEventListener(
      "scroll",
      () => {
        const isDown = area.scrollTop > lastTop;
        const isUp = area.scrollTop < lastTop;
        lastTop = area.scrollTop;

        if (returningTo !== undefined) {
          if (area.scrollTop >= returningTo - 1) {
            // Arrived. The Conversation may have grown on the way.
            keepAtBottom();
          }
        } else if (
          !isFollowing &&
          isDown &&
          getDistanceFromBottom(area) <= AT_BOTTOM_PX
        ) {
          resume();
        } else if (isMouseDown && isUp && getDistanceFromBottom(area) > 1) {
          // Dragged up. Content that shrank would have left it at the bottom.
          release();
        } else {
          showWhetherAway();
        }
      },
      { passive: true, signal },
    );

    // The area's own size changes when the composer grows, or the window does.
    const observer = new ResizeObserver(() => {
      // An empty Conversation is read from its top.
      if (!isFollowing) {
        showWhetherAway();
      } else if (returningTo === undefined && chat.messages.length > 0) {
        keepAtBottom();
      }
    });
    observer.observe(area);
    observer.observe(content);

    let messageCount = chat.messages.length;
    const stopListening = chat["~registerMessagesCallback"](() => {
      const count = chat.messages.length;
      const hasArrived = count > messageCount || chat.status === "streaming";
      messageCount = count;
      if (hasArrived && !isFollowing) {
        store.setState({ hasNewContent: true });
      }
    });

    return () => {
      listeners.abort();
      observer.disconnect();
      stopListening();
      scrollArea = undefined;
    };
  };

  return { store, attach, release, resume };
};
