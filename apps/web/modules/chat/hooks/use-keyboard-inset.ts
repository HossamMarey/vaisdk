"use client";

import { type RefObject, useEffect } from "react";

const KEYBOARD_INSET_VAR = "--keyboard-inset";

/**
 * Keeps `--keyboard-inset` on `containerRef` equal to the bottom area covered
 * by an on-screen keyboard when the browser doesn't shrink the layout viewport
 * (such as iOS Safari, where `interactive-widget=resizes-content` has no
 * effect). Runs outside React state so it never causes re-renders.
 */
export const useKeyboardInset = (
  containerRef: RefObject<HTMLElement | null>,
): void => {
  useEffect(() => {
    const viewport = window.visualViewport;
    const container = containerRef.current;

    if (!viewport || !container) {
      return;
    }

    const update = () => {
      // Pinch-zoom changes visualViewport without opening a keyboard.
      const isZoomed = Math.abs(viewport.scale - 1) > 0.01;
      const inset = isZoomed
        ? 0
        : Math.max(
            0,
            Math.round(
              window.innerHeight - viewport.height - viewport.offsetTop,
            ),
          );

      container.style.setProperty(KEYBOARD_INSET_VAR, `${inset}px`);
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    window.addEventListener("resize", update);

    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      container.style.removeProperty(KEYBOARD_INSET_VAR);
    };
  }, [containerRef]);
};
