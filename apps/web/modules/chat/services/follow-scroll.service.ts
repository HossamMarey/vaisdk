/**
 * Follow-scroll: keeps the newest text in view while the Conversation grows,
 * until the person scrolls away. It works on the DOM directly and keeps what
 * the screen shows in a store, so a growing Answer renders nothing else.
 */
import type { Chat } from "@ai-sdk/react";
import { createStore, type StoreApi } from "zustand/vanilla";

import type { ChatMessage } from "@sahm/shared";

import { AT_BOTTOM_PX } from "../constants/chat.const";
import { canScrollUpWithin } from "../utils/can-scroll-up-within.util";
import { listenForScrollInput } from "./scroll-input.service";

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
   * For something the person opens or closes, called before the page changes.
   * Following doesn't move them while it does, and goes on afterwards only if
   * the view is still at the bottom.
   */
  keepPlace: () => void;
  /**
   * Releases, and stays released while something else moves the Conversation,
   * as find does, even to its very end. The person's own scrolling ends that.
   */
  hold: () => void;
  /**
   * Follows again, from the bottom. It moves there at once, or smoothly for a
   * person who asked to be taken there and hasn't asked for less motion.
   */
  resume: (options?: { isSmooth?: boolean }) => void;
  /**
   * While following, or on the way back to the bottom. Nothing else should
   * move the Conversation then.
   */
  isFollowing: () => boolean;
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
  /** While true, reaching the bottom doesn't resume following. */
  let isHeld = false;
  /** The frame `keepPlace` waits for, to see where the view ended up. */
  let placeFrame: number | undefined;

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
    if (placeFrame !== undefined) {
      cancelAnimationFrame(placeFrame);
      placeFrame = undefined;
    }
    isFollowing = false;
    returningTo = undefined;
    showWhetherAway();
  };
  const hold = () => {
    isHeld = true;
    release();
  };
  const keepPlace = () => {
    if (!isFollowing) {
      return;
    }
    release();
    // By the next frame the page has changed, and nothing has painted yet.
    placeFrame = requestAnimationFrame(() => {
      placeFrame = undefined;
      if (scrollArea && getDistanceFromBottom(scrollArea) <= AT_BOTTOM_PX) {
        isFollowing = true;
        store.setState({ isAway: false, hasNewContent: false });
      }
    });
  };
  const resume: FollowScroll["resume"] = ({ isSmooth = false } = {}) => {
    isHeld = false;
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
    const listeners = new AbortController();
    const { signal } = listeners;
    const keepAtBottom = () => {
      moveToBottom();
      // So that a scroll up straight after this isn't taken for one down.
      lastTop = area.scrollTop;
    };
    /** The person moved up from `target`, if that moves the Conversation. */
    const moveUp = (target: EventTarget | null) => {
      isHeld = false;
      // Not `scrollTop > 0`: the browser may scroll all the way to the top
      // before it says the wheel turned.
      const canScroll = area.scrollHeight > area.clientHeight;

      if (canScroll && !canScrollUpWithin(target, area)) {
        release();
      }
    };
    /** The person moved down, which cuts short a smooth scroll of ours. */
    const moveDown = () => {
      isHeld = false;
      returningTo = undefined;
      // Already at the bottom, so no scroll will follow to say so.
      if (!isFollowing && getDistanceFromBottom(area) <= AT_BOTTOM_PX) {
        resume();
      }
    };

    listenForScrollInput(
      area,
      {
        onUp: moveUp,
        onDown: moveDown,
        onFocusScrolledUp: () => {
          if (getDistanceFromBottom(area) > AT_BOTTOM_PX) {
            release();
          }
        },
      },
      signal,
    );
    // A finger or the mouse on the Conversation cuts short a smooth scroll.
    area.addEventListener(
      "touchstart",
      () => {
        isHeld = false;
        returningTo = undefined;
      },
      { passive: true, signal },
    );
    area.addEventListener(
      "pointerdown",
      ({ pointerType }) => {
        // A finger's scrolling is read from its touch events.
        if (pointerType !== "touch") {
          isHeld = false;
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
          if (
            area.scrollTop >= returningTo - 1 ||
            getDistanceFromBottom(area) < 1
          ) {
            // Arrived. The Conversation may have grown or shrunk on the way,
            // as Messages are drawn and measured.
            keepAtBottom();
          }
        } else if (
          !isFollowing &&
          !isHeld &&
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

  return {
    store,
    attach,
    release,
    keepPlace,
    hold,
    resume,
    isFollowing: () => isFollowing,
  };
};
