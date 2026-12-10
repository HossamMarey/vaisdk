/**
 * Brings a match into view. Its Message may have to be drawn first, and what's
 * around it can still change height afterwards, so it takes a few frames.
 */
import {
  MATCH_MARGIN_PX,
  REVEAL_MAX_FRAMES,
  REVEAL_SETTLED_FRAMES,
} from "../constants/chat.const";
import type { MessageScroller } from "../types/message-scroller.interface";
import { findMessageRow } from "../utils/find-message-row.util";
import { scrollRangeIntoView } from "../utils/scroll-range-into-view.util";

interface RevealOptions {
  area: HTMLElement;
  messageId: string;
  /** The match in the drawn Message, if it's there yet. */
  getRange: (row: HTMLElement) => Range | undefined;
  scroller: MessageScroller | null;
}

/** Returns what stops it, as when the person moves on to another match. */
export const revealMatch = ({
  area,
  messageId,
  getRange,
  scroller,
}: RevealOptions): (() => void) => {
  let frames = 0;
  let settledFrames = 0;
  let nextFrame = 0;

  const step = () => {
    const row = findMessageRow(area, messageId);
    const range = row && getRange(row);

    if (!row) {
      // Again now and then: the first scroll goes by guessed heights.
      if (frames % REVEAL_SETTLED_FRAMES === 0) {
        scroller?.scrollToMessage(messageId);
      }
    } else if (range) {
      scroller?.stop();
    }
    settledFrames =
      range && !scrollRangeIntoView(range, area, MATCH_MARGIN_PX)
        ? settledFrames + 1
        : 0;
    frames += 1;
    if (settledFrames < REVEAL_SETTLED_FRAMES && frames < REVEAL_MAX_FRAMES) {
      nextFrame = requestAnimationFrame(step);
    }
  };

  step();
  return () => cancelAnimationFrame(nextFrame);
};
