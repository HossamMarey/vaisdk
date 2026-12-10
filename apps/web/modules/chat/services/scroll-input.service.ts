/**
 * Reads the person's own scrolling: the wheel, a finger and the keys. The
 * scrollbar has no event of its own, so follow-scroll watches that itself.
 */
import { SWIPE_MIN_PX } from "../constants/chat.const";
import { getScrollKeyDirection } from "../utils/get-scroll-key-direction.util";

interface ScrollInputHandlers {
  /** The person is scrolling up, starting at `target`. */
  onUp: (target: EventTarget | null) => void;
  onDown: () => void;
  /** Moving focus with Tab scrolled up to show where it went. */
  onFocusScrolledUp: () => void;
}

/** Listens until `signal` aborts. */
export const listenForScrollInput = (
  area: HTMLElement,
  { onUp, onDown, onFocusScrolledUp }: ScrollInputHandlers,
  signal: AbortSignal,
): void => {
  /** Where the finger was, while one is on the Conversation. */
  let finger: { x: number; y: number } | undefined;

  area.addEventListener(
    "wheel",
    ({ deltaX, deltaY, ctrlKey, shiftKey, target }) => {
      // Ctrl zooms, and Shift or a sideways turn is for a code block or table.
      if (ctrlKey || shiftKey || Math.abs(deltaY) <= Math.abs(deltaX)) {
        return;
      }
      if (deltaY < 0) {
        onUp(target);
      } else {
        onDown();
      }
    },
    { passive: true, signal },
  );
  area.addEventListener(
    "touchstart",
    ({ touches: [touch] }) => {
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
      // Sideways is for a code block or table.
      if (Math.abs(y) <= Math.abs(x)) {
        return;
      }
      // A finger moving down pulls earlier text into view.
      if (y > 0) {
        onUp(target);
      } else {
        onDown();
      }
    },
    { passive: true, signal },
  );
  document.addEventListener(
    "keydown",
    (event) => {
      const { key, target, defaultPrevented } = event;

      if (key === "Tab") {
        const top = area.scrollTop;
        requestAnimationFrame(() => {
          if (area.scrollTop < top) {
            onFocusScrolledUp();
          }
        });
        return;
      }
      // Keys scroll the Conversation from inside it, or when nothing has focus.
      if (
        defaultPrevented ||
        !(target instanceof Element) ||
        (target !== document.body && !area.contains(target))
      ) {
        return;
      }
      const direction = getScrollKeyDirection(event, target);

      if (direction === "up") {
        onUp(target);
      } else if (direction === "down") {
        onDown();
      }
    },
    { signal },
  );
};
