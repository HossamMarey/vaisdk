import type { MouseEvent } from "react";

/** Where an empty composer without focus is one line, as in `globals.css`. */
const SMALL_SCREEN_QUERY = "(width < 40rem)";

/**
 * For `onMouseDown` around the chat. On a small screen, pressing a button takes
 * focus from an empty composer, which shrinks it and moves the buttons above it
 * before the tap lands. So focus stays where it is.
 */
export const keepComposerOpen = (event: MouseEvent): void => {
  if (
    typeof window.matchMedia === "function" &&
    window.matchMedia(SMALL_SCREEN_QUERY).matches &&
    event.target instanceof Element &&
    event.target.closest("button") &&
    document.activeElement?.closest("[data-composer][data-empty]")
  ) {
    event.preventDefault();
  }
};
